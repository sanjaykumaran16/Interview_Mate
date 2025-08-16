import React, { useMemo, useState } from 'react';
import { Sparkles, Copy, Check, Info, ListChecks, Quote, Tags } from 'lucide-react';
import { normalizeQuestion } from '../utils/questionUtils';

const Badge = ({ children, className = '' }) => (
  <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide ${className}`}>{children}</span>
);

const Section = ({ title, icon: Icon, children }) => (
  <div>
    <div className="flex items-center mb-2">
      {Icon && <Icon className="w-4 h-4 text-gray-500 mr-2" />}
      <h3 className="text-sm font-semibold text-gray-800">{title}</h3>
    </div>
    {children}
  </div>
);

const QuestionCard = ({ question, type: typeProp, difficulty: diffProp, category: catProp }) => {
  const [copied, setCopied] = useState(false);

  const q = useMemo(() => normalizeQuestion(question, typeProp), [question, typeProp]);

  const type = typeProp || q.type;
  const difficulty = diffProp || q.difficulty;
  const category = catProp || q.category;

  const difficultyStyles = {
    easy: 'bg-green-100 text-green-700 border-green-200',
    medium: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    hard: 'bg-red-100 text-red-700 border-red-200'
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(q.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {}
  };

  return (
    <div
      className="group relative overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:shadow-lg"
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        e.currentTarget.style.setProperty('--x', `${x}px`);
        e.currentTarget.style.setProperty('--y', `${y}px`);
      }}
    >
      <div
        className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{ background: 'radial-gradient(600px circle at var(--x,50%) var(--y,50%), rgba(59,130,246,0.08), transparent 40%)' }}
      />

      <div className="p-6">
        {/* Header badges */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            {difficulty && (
              <Badge className={`${difficultyStyles[difficulty] || difficultyStyles.medium} border`}>{difficulty.toUpperCase()}</Badge>
            )}
            {category && (
              <Badge className="bg-blue-100 text-blue-700 border border-blue-200">{String(category).toUpperCase()}</Badge>
            )}
            <Badge className="bg-gray-100 text-gray-700 border border-gray-200">{(type || 'CODING').toUpperCase()}</Badge>
          </div>
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 active:scale-[0.98] transition"
            title="Copy question"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        {/* Title */}
        <div className="flex items-start gap-2 mb-3">
          <Sparkles className="w-5 h-5 text-indigo-500 mt-0.5" />
          <h2 className="text-lg font-semibold text-gray-900 leading-snug">{q.text}</h2>
        </div>

        {/* Content */}
        <div className="space-y-5">
          {type === 'coding' && q.constraints && q.constraints.length > 0 && (
            <Section title="Constraints" icon={ListChecks}>
              <ul className="grid sm:grid-cols-2 gap-2">
                {q.constraints.map((c, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                    <span className="mt-2 inline-block h-1.5 w-1.5 rounded-full bg-gray-400" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {type === 'coding' && q.examples && q.examples.length > 0 && (
            <Section title="Examples" icon={Info}>
              <div className="space-y-3">
                {q.examples.map((ex, i) => (
                  <div key={i} className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                    <div className="grid sm:grid-cols-2 gap-4 text-sm">
                      <div>
                        <div className="text-xs font-semibold text-gray-600 mb-1">Input</div>
                        <pre className="whitespace-pre-wrap break-words text-gray-800">{ex.input}</pre>
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-gray-600 mb-1">Output</div>
                        <pre className="whitespace-pre-wrap break-words text-gray-800">{ex.output}</pre>
                      </div>
                    </div>
                    {ex.explanation && (
                      <div className="mt-2 text-sm text-gray-700">
                        <span className="font-medium">Explanation:</span> {ex.explanation}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Section>
          )}

          {type === 'hr' && q.context && (
            <Section title="Context" icon={Quote}>
              <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">
                {q.context}
              </div>
            </Section>
          )}

          {type === 'hr' && q.followUpQuestions && q.followUpQuestions.length > 0 && (
            <Section title="Follow-up Questions" icon={ListChecks}>
              <ul className="space-y-1">
                {q.followUpQuestions.map((fq, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                    <span className="mt-2 inline-block h-1.5 w-1.5 rounded-full bg-gray-400" />
                    <span>{fq}</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {q.tags && q.tags.length > 0 && (
            <Section title="Tags" icon={Tags}>
              <div className="flex flex-wrap gap-2">
                {q.tags.map((t, i) => (
                  <span key={i} className="px-2 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">
                    {t}
                  </span>
                ))}
              </div>
            </Section>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuestionCard; 