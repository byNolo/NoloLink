import { useState } from 'react';
import type { FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { UtmPreset, UtmPresetInput } from '../../lib/api';
import { Badge, Button, Modal, useConfirm, useToast } from '../ui';

interface UtmPresetsModalProps {
    open: boolean;
    presets: UtmPreset[];
    onClose: () => void;
    onCreate: (data: UtmPresetInput) => Promise<UtmPreset>;
    onUpdate: (id: number, data: Partial<UtmPresetInput>) => Promise<UtmPreset>;
    onDelete: (id: number) => Promise<void>;
}

const inputCls =
    'w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-sky-500/60';

export function UtmPresetsModal({
    open,
    presets,
    onClose,
    onCreate,
    onUpdate,
    onDelete,
}: UtmPresetsModalProps) {
    const toast = useToast();
    const confirm = useConfirm();

    const [editingId, setEditingId] = useState<number | null>(null);
    const [name, setName] = useState('');
    const [source, setSource] = useState('');
    const [medium, setMedium] = useState('');
    const [campaign, setCampaign] = useState('');
    const [term, setTerm] = useState('');
    const [content, setContent] = useState('');
    const [saving, setSaving] = useState(false);

    const resetForm = () => {
        setEditingId(null);
        setName('');
        setSource('');
        setMedium('');
        setCampaign('');
        setTerm('');
        setContent('');
    };

    const startEdit = (preset: UtmPreset) => {
        setEditingId(preset.id);
        setName(preset.name);
        setSource(preset.utm_source || '');
        setMedium(preset.utm_medium || '');
        setCampaign(preset.utm_campaign || '');
        setTerm(preset.utm_term || '');
        setContent(preset.utm_content || '');
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!name.trim()) return;
        setSaving(true);
        try {
            const payload: UtmPresetInput = {
                name: name.trim(),
                utm_source: source.trim() || undefined,
                utm_medium: medium.trim() || undefined,
                utm_campaign: campaign.trim() || undefined,
                utm_term: term.trim() || undefined,
                utm_content: content.trim() || undefined,
            };
            if (editingId !== null) {
                await onUpdate(editingId, payload);
                toast.success('UTM preset updated');
            } else {
                await onCreate(payload);
                toast.success('UTM preset saved');
            }
            resetForm();
        } catch (err: any) {
            toast.error(err?.message || 'Failed to save UTM preset');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (preset: UtmPreset) => {
        const ok = await confirm({
            title: `Delete "${preset.name}"?`,
            description: 'Existing links that already used this preset will keep their UTM parameters.',
            confirmLabel: 'Delete',
            variant: 'danger',
        });
        if (!ok) return;
        try {
            await onDelete(preset.id);
            if (editingId === preset.id) resetForm();
            toast.success('UTM preset deleted');
        } catch (err: any) {
            toast.error(err?.message || 'Failed to delete UTM preset');
        }
    };

    return (
        <Modal
            open={open}
            onClose={() => {
                resetForm();
                onClose();
            }}
            title="Saved UTM Presets"
            description="Reusable UTM parameter templates shared across your organization."
            maxWidth="xl"
        >
            <div className="space-y-6">
                <form onSubmit={handleSubmit} className="p-4 rounded-xl bg-zinc-900/50 border border-zinc-800 space-y-3">
                    <div className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                        {editingId !== null ? 'Edit Preset' : 'New Preset'}
                    </div>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Preset name (e.g. Discord Announcement)"
                        required
                        className={inputCls}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input type="text" value={source} onChange={(e) => setSource(e.target.value)} placeholder="utm_source" className={inputCls} />
                        <input type="text" value={medium} onChange={(e) => setMedium(e.target.value)} placeholder="utm_medium" className={inputCls} />
                        <input type="text" value={campaign} onChange={(e) => setCampaign(e.target.value)} placeholder="utm_campaign" className={inputCls} />
                        <input type="text" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="utm_term" className={inputCls} />
                        <input type="text" value={content} onChange={(e) => setContent(e.target.value)} placeholder="utm_content" className={`${inputCls} sm:col-span-2`} />
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-1">
                        {editingId !== null && (
                            <Button variant="ghost" size="sm" onClick={resetForm}>
                                Cancel edit
                            </Button>
                        )}
                        <Button type="submit" size="sm" loading={saving} icon={<Plus className="w-3.5 h-3.5" />}>
                            {editingId !== null ? 'Update Preset' : 'Save Preset'}
                        </Button>
                    </div>
                </form>

                <div className="divide-y divide-zinc-800/80 border border-zinc-800 rounded-xl overflow-hidden">
                    {presets.length === 0 ? (
                        <div className="py-8 text-center text-sm text-zinc-500">
                            No saved UTM presets yet.
                        </div>
                    ) : (
                        presets.map((preset) => (
                            <div key={preset.id} className="flex items-center justify-between gap-4 px-4 py-3 bg-[#121215] hover:bg-zinc-900/60 transition-colors">
                                <div className="min-w-0 space-y-1">
                                    <div className="text-sm font-medium text-zinc-100 truncate">{preset.name}</div>
                                    <div className="flex flex-wrap gap-1">
                                        {preset.utm_source && <Badge variant="brand" size="xs">src: {preset.utm_source}</Badge>}
                                        {preset.utm_medium && <Badge variant="default" size="xs">med: {preset.utm_medium}</Badge>}
                                        {preset.utm_campaign && <Badge variant="purple" size="xs">cmp: {preset.utm_campaign}</Badge>}
                                        {preset.utm_term && <Badge variant="default" size="xs">trm: {preset.utm_term}</Badge>}
                                        {preset.utm_content && <Badge variant="default" size="xs">cnt: {preset.utm_content}</Badge>}
                                    </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => startEdit(preset)}
                                        aria-label={`Edit ${preset.name}`}
                                        className="p-1.5 rounded-lg text-zinc-500 hover:text-sky-400 hover:bg-sky-500/10 transition-colors cursor-pointer"
                                    >
                                        <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => void handleDelete(preset)}
                                        aria-label={`Delete ${preset.name}`}
                                        className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </Modal>
    );
}
