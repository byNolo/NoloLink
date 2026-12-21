interface TriStateToggleProps {
    label: string;
    value: boolean | null;
    onChange: (val: boolean | null) => void;
}

export function TriStateToggle({ label, value, onChange }: TriStateToggleProps) {
    return (
        <div>
            <label className="block text-xs font-medium text-zinc-400 mb-2">{label}</label>
            <div className="flex bg-zinc-950 rounded-lg p-1 border border-zinc-800">
                <button
                    type="button"
                    onClick={() => onChange(null)}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all cursor-pointer ${
                        value === null ? 'bg-zinc-700 text-white shadow-xs' : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                >
                    No Change
                </button>
                <button
                    type="button"
                    onClick={() => onChange(true)}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all cursor-pointer ${
                        value === true ? 'bg-sky-600 text-white shadow-xs' : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                >
                    Yes
                </button>
                <button
                    type="button"
                    onClick={() => onChange(false)}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all cursor-pointer ${
                        value === false ? 'bg-red-500/20 text-red-300 border border-red-500/30 shadow-xs' : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                >
                    No
                </button>
            </div>
        </div>
    );
}
