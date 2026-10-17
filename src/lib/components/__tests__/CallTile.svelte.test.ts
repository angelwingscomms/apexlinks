// @vitest-environment jsdom
import { describe, it, expect, vi, beforeAll } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import CallTile from '../CallTile.svelte';

beforeAll(() => {
	Object.defineProperty(HTMLVideoElement.prototype, 'videoWidth', {
		configurable: true,
		get: () => 640
	});
	HTMLVideoElement.prototype.play = () => Promise.resolve();
});

describe('CallTile veil', () => {
	it('blurs a stranger until you tap to see', async () => {
		const onunveil = vi.fn();
		const { container } = render(CallTile, {
			props: { stream: {} as MediaStream, name: 'ada', veil: true, onunveil }
		});
		await fireEvent(container.querySelector('video')!, new Event('loadedmetadata'));
		expect(container.querySelector('video')!.className).toContain('blur-2xl');
		await fireEvent.click(screen.getByText('tap to see'));
		expect(onunveil).toHaveBeenCalled();
	});

	it('shows the picture as is without a veil', async () => {
		const { container } = render(CallTile, { props: { stream: {} as MediaStream, name: 'ada' } });
		await fireEvent(container.querySelector('video')!, new Event('loadedmetadata'));
		expect(container.querySelector('video')!.className).not.toContain('blur-2xl');
		expect(screen.queryByText('tap to see')).toBeNull();
	});
});
