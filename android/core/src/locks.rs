//! The locks a call needs. The usual ones for this library drag in a big C library, so these are
//! made from `ring`, which the app already carries, and the two small Rust pieces it lacks.
use aes::cipher::{BlockCipherEncrypt, KeyInit, KeyIvInit, StreamCipher};
use ring::signature::{ECDSA_P256_SHA256_ASN1_SIGNING, EcdsaKeyPair, KeyPair};
use ring::{aead, digest, hmac, rand::SystemRandom};
use std::sync::Arc;
use std::time::Instant;
use str0m::crypto::dtls::*;
use str0m::crypto::*;

#[derive(Debug)]
struct Locks;
static LOCKS: Locks = Locks;

pub fn provider() -> CryptoProvider {
    CryptoProvider { srtp_provider: &LOCKS, sha1_hmac_provider: &LOCKS, sha1_provider: &LOCKS, sha256_provider: &LOCKS, dtls_provider: &LOCKS }
}

pub fn sign(key: &[u8], parts: &[&[u8]]) -> [u8; 20] {
    let mut c = hmac::Context::with_key(&hmac::Key::new(hmac::HMAC_SHA1_FOR_LEGACY_USE_ONLY, key));
    parts.iter().for_each(|p| c.update(p));
    c.sign().as_ref().try_into().unwrap()
}
impl Sha1HmacProvider for Locks {
    fn sha1_hmac(&self, key: &[u8], payloads: &[&[u8]]) -> [u8; 20] {
        sign(key, payloads)
    }
}
impl Sha1Provider for Locks {
    fn sha1(&self, data: &[u8]) -> [u8; 20] {
        digest::digest(&digest::SHA1_FOR_LEGACY_USE_ONLY, data).as_ref().try_into().unwrap()
    }
}
impl Sha256Provider for Locks {
    fn sha256(&self, data: &[u8]) -> [u8; 32] {
        digest::digest(&digest::SHA256, data).as_ref().try_into().unwrap()
    }
}

// ---- sound and pictures ----

/// one block of the key stretcher, then the padding block it expects after it
fn block<C: BlockCipherEncrypt + KeyInit>(key: &[u8], input: &[u8], out: &mut [u8]) {
    let c = C::new_from_slice(key).unwrap();
    out[..16].copy_from_slice(input);
    out[16..32].fill(16);
    out[..32].chunks_exact_mut(16).for_each(|b| c.encrypt_block(b.try_into().unwrap()));
}
impl SrtpProvider for Locks {
    fn aes_128_cm_sha1_80(&self) -> &'static dyn SupportedAes128CmSha1_80 {
        &LOCKS
    }
    fn aead_aes_128_gcm(&self) -> &'static dyn SupportedAeadAes128Gcm {
        &LOCKS
    }
    fn aead_aes_256_gcm(&self) -> &'static dyn SupportedAeadAes256Gcm {
        &LOCKS
    }
    fn srtp_aes_128_ecb_round(&self, key: &[u8], input: &[u8], output: &mut [u8]) {
        block::<aes::Aes128>(key, input, output);
    }
    fn srtp_aes_256_ecb_round(&self, key: &[u8], input: &[u8], output: &mut [u8]) {
        block::<aes::Aes256>(key, input, output);
    }
}

#[derive(Debug)]
struct Counter([u8; 16]);
impl SupportedAes128CmSha1_80 for Locks {
    fn create_cipher(&self, key: [u8; 16], _: bool) -> Box<dyn Aes128CmSha1_80Cipher> {
        Box::new(Counter(key))
    }
}
impl Aes128CmSha1_80Cipher for Counter {
    fn encrypt(&mut self, iv: &[u8; 16], input: &[u8], output: &mut [u8]) -> Result<(), CryptoError> {
        let out = &mut output[..input.len()];
        out.copy_from_slice(input);
        ctr::Ctr128BE::<aes::Aes128>::new(&self.0.into(), iv.into()).apply_keystream(out);
        Ok(())
    }
    fn decrypt(&mut self, iv: &[u8; 16], input: &[u8], output: &mut [u8]) -> Result<(), CryptoError> {
        self.encrypt(iv, input, output)
    }
}

#[derive(Debug)]
struct Gcm(aead::LessSafeKey);
fn bad<E>(_: E) -> CryptoError {
    CryptoError::Other("aes-gcm".into())
}
impl Gcm {
    fn new(kind: &'static aead::Algorithm, key: &[u8]) -> Box<Gcm> {
        Box::new(Gcm(aead::LessSafeKey::new(aead::UnboundKey::new(kind, key).unwrap())))
    }
    fn seal(&self, iv: &[u8; 12], aad: &[u8], input: &[u8], out: &mut [u8]) -> Result<(), CryptoError> {
        let (text, tag) = out.split_at_mut(input.len());
        text.copy_from_slice(input);
        let t = self.0.seal_in_place_separate_tag(aead::Nonce::assume_unique_for_key(*iv), aead::Aad::from(aad), text).map_err(bad)?;
        tag[..16].copy_from_slice(t.as_ref());
        Ok(())
    }
    fn open(&self, iv: &[u8; 12], aads: &[&[u8]], input: &[u8], out: &mut [u8]) -> Result<usize, CryptoError> {
        let (text, tag) = input.split_at(input.len() - 16);
        let out = &mut out[..text.len()];
        out.copy_from_slice(text);
        let tag = aead::Tag::try_from(tag).map_err(bad)?;
        self.0.open_in_place_separate_tag(aead::Nonce::assume_unique_for_key(*iv), aead::Aad::from(aads.concat()), tag, out, 0..).map_err(bad)?;
        Ok(text.len())
    }
}
macro_rules! gcm {
    ($make:ident, $cipher:ident, $kind:ident, $n:literal) => {
        impl $make for Locks {
            fn create_cipher(&self, key: [u8; $n], _: bool) -> Box<dyn $cipher> {
                Gcm::new(&aead::$kind, &key)
            }
        }
        impl $cipher for Gcm {
            fn encrypt(&mut self, iv: &[u8; 12], aad: &[u8], input: &[u8], output: &mut [u8]) -> Result<(), CryptoError> {
                self.seal(iv, aad, input, output)
            }
            fn decrypt(&mut self, iv: &[u8; 12], aads: &[&[u8]], input: &[u8], output: &mut [u8]) -> Result<usize, CryptoError> {
                self.open(iv, aads, input, output)
            }
        }
    };
}
gcm!(SupportedAeadAes128Gcm, AeadAes128GcmCipher, AES_128_GCM, 16);
gcm!(SupportedAeadAes256Gcm, AeadAes256GcmCipher, AES_256_GCM, 32);

// ---- the handshake ----

/// A throwaway name card for one call. The other side checks it against the fingerprint that came
/// through the signed-in chat line, so nothing in it but the key means anything.
pub fn card() -> DtlsCert {
    let rng = SystemRandom::new();
    let kind = &ECDSA_P256_SHA256_ASN1_SIGNING;
    let key = EcdsaKeyPair::generate_pkcs8(kind, &rng).unwrap();
    let pair = EcdsaKeyPair::from_pkcs8(kind, key.as_ref(), &rng).unwrap();
    let wrap = |tag: u8, v: &[&[u8]]| {
        let v = v.concat();
        let n = v.len();
        let len = match n { 0..128 => vec![n as u8], 128..256 => vec![0x81, n as u8], _ => vec![0x82, (n >> 8) as u8, n as u8] };
        [&[tag], &len[..], &v[..]].concat()
    };
    const SIGNED: &[u8] = b"\x30\x0a\x06\x08\x2a\x86\x48\xce\x3d\x04\x03\x02"; // ecdsa, sha-256
    const NAME: &[u8] = b"\x30\x0c\x31\x0a\x30\x08\x06\x03\x55\x04\x03\x0c\x01a";
    const DATES: &[u8] = b"\x30\x1e\x17\x0d200101000000Z\x17\x0d491231235959Z";
    const POINT: &[u8] = b"\x30\x13\x06\x07\x2a\x86\x48\xce\x3d\x02\x01\x06\x08\x2a\x86\x48\xce\x3d\x03\x01\x07";
    let public = wrap(0x30, &[POINT, &wrap(3, &[&[0], pair.public_key().as_ref()])]);
    let body = wrap(0x30, &[&[2, 1, 1], SIGNED, NAME, DATES, NAME, &public]);
    let sig = pair.sign(&rng, &body).unwrap();
    DtlsCert { certificate: wrap(0x30, &[&body, SIGNED, &wrap(3, &[&[0], sig.as_ref()])]), private_key: key.as_ref().to_vec() }
}

impl DtlsProvider for Locks {
    fn generate_certificate(&self) -> Option<DtlsCert> {
        Some(card())
    }
    fn new_dtls(&self, cert: &DtlsCert, now: Instant, _: DtlsVersion, mtu: Option<usize>) -> Result<Box<dyn DtlsInstance>, CryptoError> {
        // the connection check already proved the address, so no cookie round trip
        let c = dimpl::Config::builder().use_server_cookie(false).mtu(mtu.unwrap_or(1150));
        let c = c.build().map_err(|e| CryptoError::Other(e.to_string()))?;
        Ok(Box::new(Hands(dimpl::Dtls::new_12(Arc::new(c), cert.clone(), now))))
    }
}
struct Hands(dimpl::Dtls);
impl std::fmt::Debug for Hands {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str("Hands")
    }
}
impl DtlsInstance for Hands {
    fn set_active(&mut self, active: bool) {
        self.0.set_active(active)
    }
    fn handle_packet(&mut self, packet: &[u8]) -> Result<(), DtlsImplError> {
        self.0.handle_packet(packet)
    }
    fn poll_output<'a>(&mut self, buf: &'a mut [u8]) -> DtlsOutput<'a> {
        self.0.poll_output(buf)
    }
    fn handle_timeout(&mut self, now: Instant) -> Result<(), DtlsImplError> {
        self.0.handle_timeout(now)
    }
    fn send_application_data(&mut self, data: &[u8]) -> Result<usize, DtlsImplError> {
        self.0.send_application_data(data)
    }
    fn is_active(&self) -> bool {
        self.0.is_active()
    }
    fn protocol_version(&self) -> Option<ProtocolVersion> {
        self.0.protocol_version()
    }
    fn is_closing(&self) -> bool {
        self.0.is_closing()
    }
    fn is_closed(&self) -> bool {
        self.0.is_closed()
    }
    fn close(&mut self) -> Result<(), DtlsImplError> {
        self.0.close()
    }
}

#[cfg(test)]
mod test {
    use super::*;

    /// known answers: RFC 3711 B.2 (counter), RFC 7714 16.1.1 (gcm), RFC 2202 case 2 (sign)
    #[test]
    fn known_answers() {
        let hex = |s: &str| (0..s.len()).step_by(2).map(|i| u8::from_str_radix(&s[i..i + 2], 16).unwrap()).collect::<Vec<u8>>();
        let key = hex("2B7E151628AED2A6ABF7158809CF4F3C").try_into().unwrap();
        let iv = hex("F0F1F2F3F4F5F6F7F8F9FAFBFCFD0000").try_into().unwrap();
        let mut out = [0; 32];
        Counter(key).encrypt(&iv, &[0; 32], &mut out).unwrap();
        assert_eq!(out[..], hex("E03EAD0935C95E80E166B16DD92B4EB4D23513162B02D0F72A43A2FE4A5F97AB"));

        let key: Vec<u8> = (0..16).collect();
        let g = Gcm::new(&aead::AES_128_GCM, &key);
        let iv = hex("51753c6580c2726f20718414").try_into().unwrap();
        let aad = hex("8040f17b8041f8d35501a0b2");
        let text = hex("47616c6c696120657374206f6d6e69732064697669736120696e207061727465732074726573");
        let mut out = vec![0; text.len() + 16];
        g.seal(&iv, &aad, &text, &mut out).unwrap();
        assert_eq!(out, hex("f24de3a3fb34de6cacba861c9d7e4bcabe633bd50d294e6f42a5f47a51c7d19b36de3adf8833899d7f27beb16a9152cf765ee4390cce"));
        let mut back = vec![0; text.len()];
        assert_eq!(g.open(&iv, &[&aad[..4], &aad[4..]], &out, &mut back).unwrap(), text.len());
        assert_eq!(back, text);
        out[3] ^= 1;
        assert!(g.open(&iv, &[&aad], &out, &mut back).is_err());

        assert_eq!(sign(b"Jefe", &[b"what do ya ", b"want for nothing?"])[..], hex("effcdf6ae5eb2fa2d27416d5f184df9c259a7c79"));
    }
}
