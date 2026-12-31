import { PARAMETERS, type Parameter } from "@/domain/types";
import { Select } from "@/components/common/field";
import { usePreferences } from "@/providers/preferences";

interface ParameterSelectProps {
  label: string;
  value: Parameter;
  onChange: (parameter: Parameter) => void;
}

export function ParameterSelect({ label, value, onChange }: ParameterSelectProps) {
  const { t } = usePreferences();
  return (
    <Select
      aria-label={label}
      className="w-auto"
      value={value}
      onChange={(event) => onChange(event.target.value as Parameter)}
    >
      {PARAMETERS.map((parameter) => (
        <option key={parameter} value={parameter}>
          {t(`param.${parameter}`)}
        </option>
      ))}
    </Select>
  );
}
