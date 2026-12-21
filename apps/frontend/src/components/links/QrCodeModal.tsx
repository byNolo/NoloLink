import { useRef } from 'react';
import QRCode from 'react-qr-code';
import { Check, Copy, Download } from 'lucide-react';
import type { Link } from '../../lib/api';
import { buildShortUrl, formatShortDisplay } from '../../lib/urls';
import { useCopyToClipboard } from '../../hooks/useCopyToClipboard';
import { Button, Modal } from '../ui';

interface QrCodeModalProps {
    link: Link | null;
    onClose: () => void;
}

export function QrCodeModal({ link, onClose }: QrCodeModalProps) {
    const svgWrapperRef = useRef<HTMLDivElement>(null);
    const { copiedKey, copy } = useCopyToClipboard();

    if (!link) return null;

    const shortUrl = buildShortUrl(link.short_code);
    const shortDisplay = formatShortDisplay(link.short_code);

    const downloadSvg = () => {
        const svgEl = svgWrapperRef.current?.querySelector('svg');
        if (!svgEl) return;
        const serializer = new XMLSerializer();
        const source = serializer.serializeToString(svgEl);
        const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `nololink-${link.short_code}.svg`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const downloadPng = () => {
        const svgEl = svgWrapperRef.current?.querySelector('svg');
        if (!svgEl) return;
        const serializer = new XMLSerializer();
        const source = serializer.serializeToString(svgEl);
        const img = new Image();
        const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const size = 512;
            const pad = 40;
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, size, size);
            ctx.drawImage(img, pad, pad, size - pad * 2, size - pad * 2);
            URL.revokeObjectURL(url);
            const pngUrl = canvas.toDataURL('image/png');
            const a = document.createElement('a');
            a.href = pngUrl;
            a.download = `nololink-${link.short_code}.png`;
            a.click();
        };
        img.src = url;
    };

    return (
        <Modal
            open={Boolean(link)}
            onClose={onClose}
            title="QR Code"
            description={link.title || shortDisplay}
            maxWidth="sm"
        >
            <div className="flex flex-col items-center gap-5">
                <div
                    ref={svgWrapperRef}
                    className="bg-white p-4 rounded-2xl shadow-lg border border-zinc-200"
                >
                    <QRCode value={shortUrl} size={200} />
                </div>

                <div className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800">
                    <span className="flex-1 text-xs font-mono text-sky-400 truncate">{shortDisplay}</span>
                    <button
                        type="button"
                        onClick={() => void copy(shortUrl, 'qr', 'Short URL copied')}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
                        title="Copy short URL"
                    >
                        {copiedKey === 'qr' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                            <Copy className="w-3.5 h-3.5" />
                        )}
                    </button>
                </div>

                <div className="w-full grid grid-cols-2 gap-2.5">
                    <Button variant="secondary" size="sm" icon={<Download className="w-3.5 h-3.5" />} onClick={downloadPng}>
                        Download PNG
                    </Button>
                    <Button variant="outline" size="sm" icon={<Download className="w-3.5 h-3.5" />} onClick={downloadSvg}>
                        Download SVG
                    </Button>
                </div>
            </div>
        </Modal>
    );
}
