import type { ClientClarificationQuestion } from '../types/clientQuestions'
import { formatClientQuestionsForCopy } from '../services/copyFormatting'
import { CopyTextButton } from './CopyTextButton'

type ClientQuestionsProps = {
  questions: ClientClarificationQuestion[]
}

export function ClientQuestions({ questions }: ClientQuestionsProps) {
  return (
    <section
      aria-labelledby="client-questions-title"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/60 sm:p-8"
    >
      <header className="mb-5 border-b border-slate-100 pb-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">
              Client follow-up
            </p>
            <h2
              className="mt-2 text-2xl font-semibold tracking-tight text-slate-950"
              id="client-questions-title"
            >
              Client clarification questions
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              These prioritised questions address the project decisions still marked To be confirmed.
            </p>
          </div>
          {questions.length > 0 && (
            <CopyTextButton
              id="copy-client-questions"
              label="Copy questions"
              text={formatClientQuestionsForCopy(questions)}
            />
          )}
        </div>
      </header>

      {questions.length > 0 ? (
        <ol className="space-y-3">
          {questions.map((question, index) => (
            <li
              className="flex min-w-0 items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              key={question.id}
            >
              <span
                aria-label={`Question ${index + 1}`}
                className="flex size-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700"
              >
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium leading-6 text-slate-900">
                  {question.text}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  {question.category}
                </p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p
          aria-live="polite"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm leading-6 text-emerald-800"
          role="status"
        >
          All project decisions on this checklist are marked resolved. This does not change
          any findings in the analysis above.
        </p>
      )}
    </section>
  )
}
