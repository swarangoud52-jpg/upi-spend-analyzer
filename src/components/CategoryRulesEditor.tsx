import { DEFAULT_CATEGORY_RULES, parseKeywordsInput } from '../lib/categorizer/categorizer';
import type { CategoryRule } from '../types/transaction';

interface CategoryRulesEditorProps {
  rules: CategoryRule[];
  onChange: (rules: CategoryRule[]) => void;
}

export function CategoryRulesEditor({ rules, onChange }: CategoryRulesEditorProps) {
  function handleRuleChange(category: CategoryRule['category'], value: string) {
    const keywords = parseKeywordsInput(value);
    const next = rules.map((rule) =>
      rule.category === category ? { ...rule, keywords } : rule,
    );
    onChange(next);
  }

  function handleReset() {
    onChange(DEFAULT_CATEGORY_RULES);
  }

  return (
    <section className="card" aria-labelledby="rules-heading">
      <div className="upload-header">
        <div>
          <h2 id="rules-heading">3. Category keyword rules</h2>
          <p className="muted">
            Edit comma-separated keywords to control how transactions are categorized. Rules run top to bottom; unmatched items go to Other.
          </p>
        </div>
        <button type="button" className="button" onClick={handleReset}>
          Reset defaults
        </button>
      </div>

      <div className="rules-grid">
        {rules.map((rule) => (
          <label key={rule.category} className="rule-field">
            <span>{rule.category}</span>
            <input
              type="text"
              defaultValue={rule.keywords.join(', ')}
              key={`${rule.category}-${rule.keywords.join('|')}`}
              onBlur={(e) => handleRuleChange(rule.category, e.target.value)}
              placeholder="e.g. swiggy, zomato, cafe"
            />
          </label>
        ))}
      </div>
    </section>
  );
}
