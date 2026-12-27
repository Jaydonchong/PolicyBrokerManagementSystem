import { StringListInput } from '@qbe/ui';
import { MAX_POLICY_URLS } from '../data/policyUrls';

export function PolicyUrlFields({
  urls,
  disabled,
  onChange,
}: {
  urls: string[];
  disabled?: boolean;
  onChange: (urls: string[]) => void;
}) {
  return (
    <StringListInput
      label="URLs"
      itemLabel="URL"
      value={urls}
      maxItems={MAX_POLICY_URLS}
      disabled={disabled}
      onChange={onChange}
    />
  );
}
