//! Sound for a call: packs the microphone, unpacks and mixes everyone else.
use std::collections::VecDeque;
use std::sync::{Arc, Mutex};
use unsafe_libopus::*;

/// 20 ms at 48,000 samples a second
pub const STEP: usize = 960;

struct Enc(*mut OpusEncoder);
unsafe impl Send for Enc {}
static MOUTH: Mutex<Option<Enc>> = Mutex::new(None);

struct Ear {
    who: String,
    dec: *mut OpusDecoder,
    /// sound waiting its turn, by time
    q: VecDeque<(u64, Arc<[u8]>)>,
    pcm: VecDeque<i16>,
    next: u64,
    run: bool,
    /// steps played with nothing left to play
    dry: usize,
    /// packets to hold back before playing; grows on a bumpy line, shrinks on a smooth one
    hold: usize,
    least: usize,
    steps: usize,
}
unsafe impl Send for Ear {}
static EARS: Mutex<Vec<Ear>> = Mutex::new(vec![]);

/// one step of the microphone, packed
pub fn pack(pcm: &[i16]) -> Vec<u8> {
    let mut m = MOUTH.lock().unwrap();
    let enc = m.get_or_insert_with(|| unsafe {
        let e = opus_encoder_create(48000, 1, OPUS_APPLICATION_VOIP, &mut 0);
        opus_encoder_ctl!(e, OPUS_SET_BITRATE_REQUEST, 32000);
        opus_encoder_ctl!(e, OPUS_SET_COMPLEXITY_REQUEST, 5);
        // each packet also carries a rough copy of the one before, for lines that lose some
        opus_encoder_ctl!(e, OPUS_SET_INBAND_FEC_REQUEST, 1);
        opus_encoder_ctl!(e, OPUS_SET_PACKET_LOSS_PERC_REQUEST, 10);
        Enc(e)
    });
    let mut out = vec![0; 1000];
    let n = unsafe { opus_encode(enc.0, pcm.as_ptr(), pcm.len() as i32, out.as_mut_ptr(), out.len() as i32) };
    out.truncate(n.max(0) as usize);
    out
}

pub fn put(who: &str, at: u64, b: Arc<[u8]>) {
    let mut ears = EARS.lock().unwrap();
    let i = ears.iter().position(|e| e.who == who).unwrap_or_else(|| {
        let dec = unsafe { opus_decoder_create(48000, 1, &mut 0) };
        ears.push(Ear { who: who.into(), dec, q: VecDeque::new(), pcm: VecDeque::new(), next: 0, run: false, dry: 0, hold: 3, least: 99, steps: 0 });
        ears.len() - 1
    });
    ears[i].q.push_back((at, b));
}
pub fn drop_one(who: &str) {
    EARS.lock().unwrap().retain(|e| e.who != who);
}
pub fn clear() {
    EARS.lock().unwrap().clear();
    *MOUTH.lock().unwrap() = None;
}
impl Drop for Ear {
    fn drop(&mut self) {
        unsafe { opus_decoder_destroy(self.dec) }
    }
}
impl Drop for Enc {
    fn drop(&mut self) {
        unsafe { opus_encoder_destroy(self.0) }
    }
}

impl Ear {
    /// unpacks one packet; none at all makes the decoder guess, `mend` uses the copy inside the next one
    fn open(&mut self, b: Option<&[u8]>, mend: bool) {
        let mut o = [0i16; 5760];
        let max = if b.is_none() || mend { STEP } else { o.len() };
        let (p, n) = b.map_or((std::ptr::null(), 0), |b| (b.as_ptr(), b.len() as i32));
        let n = unsafe { opus_decode(self.dec, p, n, o.as_mut_ptr(), max as i32, mend as i32) }.max(0) as usize;
        self.pcm.extend(&o[..n]);
        self.next += if n == 0 { STEP as u64 } else { n as u64 };
    }
    fn fill(&mut self) {
        while self.pcm.len() < STEP {
            if !self.run {
                if self.q.len() < self.hold {
                    return;
                }
                (self.run, self.next, self.dry) = (true, self.q[0].0, 0);
            }
            match self.q.front().map(|(t, _)| t.wrapping_sub(self.next) as i64) {
                Some(late) if late < 0 => drop(self.q.pop_front()),
                Some(0) => {
                    let b = self.q.pop_front().unwrap().1;
                    self.dry = 0;
                    self.open(Some(&b), false);
                }
                // one went missing
                Some(gap) if gap <= 5 * STEP as i64 => {
                    let b = self.q[0].1.clone();
                    let mend = gap == STEP as i64;
                    self.open(mend.then_some(&b), mend);
                }
                // they were silent on purpose
                Some(_) => self.next = self.q[0].0,
                None if self.dry < 5 => {
                    self.dry += 1;
                    self.open(None, false);
                }
                None => {
                    (self.run, self.hold) = (false, (self.hold + 1).min(9));
                    return;
                }
            }
        }
        // if even the lowest point of the last five seconds had spare packets, the delay is too long
        self.least = self.least.min(self.q.len());
        self.steps += 1;
        if self.steps == 250 {
            if self.least > 1 {
                self.q.pop_front();
                self.next = self.q[0].0;
                self.hold = self.hold.saturating_sub(1).max(2);
            }
            (self.steps, self.least) = (0, 99);
        }
        while self.q.len() > 15 {
            self.q.pop_front();
            self.next = self.q[0].0;
        }
    }
}

/// everyone's next 20 ms, added together
pub fn mix(out: &mut [i16]) {
    out.fill(0);
    for e in EARS.lock().unwrap().iter_mut() {
        e.fill();
        let n = e.pcm.len().min(out.len());
        for (o, v) in out.iter_mut().zip(e.pcm.drain(..n)) {
            *o = o.saturating_add(v);
        }
    }
}

#[cfg(test)]
mod test {
    use super::*;

    /// a tone goes in, some packets get lost and some swap places, and the tone still comes out
    #[test]
    fn bumpy_line() {
        let tone = |i: usize| ((i as f32 * 440.0 * std::f32::consts::TAU / 48000.0).sin() * 8000.0) as i16;
        let packs: Vec<_> = (0..200).map(|k| pack(&(0..STEP).map(|i| tone(k * STEP + i)).collect::<Vec<_>>())).collect();
        assert!(packs.iter().all(|p| p.len() > 2 && p.len() < 200));
        let (mut out, mut quiet) = ([0; STEP], 0);
        for k in 0..200 {
            if k % 20 != 7 {
                put("a", 1000 + (k * STEP) as u64, packs[k].clone().into());
            }
            mix(&mut out);
            let loud = (out.iter().map(|v| (*v as f64).powi(2)).sum::<f64>() / STEP as f64).sqrt();
            if k > 5 && loud < 3000.0 {
                quiet += 1;
            }
        }
        assert!(quiet == 0, "{quiet} silent steps");
        for _ in 0..20 {
            mix(&mut out);
        }
        assert_eq!(out, [0; STEP]);
        clear();
    }
}
