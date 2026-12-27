import { MAX_POLICY_URLS } from '../data/policyUrls';

export function PolicyUrlFields({
  urls,
  onChange,
}: {
  urls: string[];
  onChange: (urls: string[]) => void;
}) {
  return (
    <fieldset className="policy-url-fields">
      <legend>URLs</legend>
      {urls.map((url, index) => (
        <div className="policy-url-row" key={index}>
          <label className="q-field">
            <span>URL {index + 1}</span>
            <input
              value={url}
              onChange={(event) =>
                onChange(
                  urls.map((value, position) => (position === index ? event.target.value : value)),
                )
              }
            />
          </label>
          <button
            className="q-button"
            type="button"
            aria-label={`Remove URL ${index + 1}`}
            onClick={() => onChange(urls.filter((_, position) => position !== index))}
          >
            Remove
          </button>
        </div>
      ))}
      <button
        className="q-button"
        type="button"
        disabled={urls.length >= MAX_POLICY_URLS}
        onClick={() => {
          if (urls.length < MAX_POLICY_URLS) onChange([...urls, '']);
        }}
      >
        Add URL
      </button>
    </fieldset>
  );
}
