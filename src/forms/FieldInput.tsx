import { useTheme } from "../theme/ThemeContext";
import type { FormField } from "../types/formConfig";

/** ONE renderer switching on field.type — adding a field type = one case here. */
export default function FieldInput({
  field,
  value,
  onChange,
  invalid,
}: {
  field: FormField;
  value: string;
  onChange: (v: string) => void;
  invalid?: boolean;
}) {
  const { theme } = useTheme();

  const attributes = { id: "update-" + field.id, "aria-invalid": Boolean(invalid), "aria-required": Boolean(field.required) };
  const base = {
    background: theme.searchBg,
    border: `1px solid ${invalid ? theme.urgentAlertBorder : theme.searchBorder}`,
    color: theme.searchColor,
  };

  switch (field.type) {
    case "select":
      return (
        <select
          {...attributes}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full text-sm rounded-xl px-3 py-2.5 cursor-pointer"
          style={{ ...base, background: theme.selectBg, color: theme.selectColor }}
        >
          <option value="">— select —</option>
          {(field.options ?? []).map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      );
    case "textarea":
      return (
        <textarea
          {...attributes}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={4}
          maxLength={5000}
          placeholder={field.required ? "Enter details, or “N/A” if nothing to report…" : "Optional…"}
          className="w-full text-sm rounded-xl px-3 py-2.5 resize-y leading-relaxed"
          style={base}
        />
      );
    case "radio":
      return (
        <div role="group" aria-label={field.label} className="flex flex-wrap gap-2">
          {(field.options ?? []).map((o) => (
            <button
              key={o}
              aria-pressed={value === o}
              type="button"
              onClick={() => onChange(o)}
              className="text-sm rounded-lg px-3 py-1.5 cursor-pointer"
              style={
                value === o
                  ? {
                      background: theme.filterBtnActiveBg,
                      border: `1px solid ${theme.filterBtnActiveBorder}`,
                      color: theme.filterBtnActiveText,
                    }
                  : {
                      background: theme.filterBtnBg,
                      border: `1px solid ${theme.filterBtnBorder}`,
                      color: theme.filterBtnText,
                    }
              }
            >
              {o}
            </button>
          ))}
        </div>
      );
    default:
      // text | number | date share the same input shell
      return (
        <input
          type={field.type}
          {...attributes}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full text-sm rounded-xl px-3 py-2.5"
          style={base}
        />
      );
  }
}
