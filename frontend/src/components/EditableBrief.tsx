import type { ProjectBrief, ProjectBriefSection } from '../types/projectBrief'
import { projectBriefSections } from '../types/projectBrief'
import { formatProjectBriefForCopy } from '../services/copyFormatting'
import { CopyTextButton } from './CopyTextButton'

type EditableBriefProps = {
  brief: ProjectBrief
  onChange: (section: ProjectBriefSection, value: string) => void
}

export function EditableBrief({ brief, onChange }: EditableBriefProps) {
  return (
    <section
      aria-labelledby="editable-brief-title"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/60 sm:p-8"
    >
      <header className="mb-6 border-b border-slate-100 pb-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">
              Project brief
            </p>
            <h2
              className="mt-2 text-2xl font-semibold tracking-tight text-slate-950"
              id="editable-brief-title"
            >
              Editable project brief
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              Refine the confirmed details below. Items that still need a decision are marked To be confirmed.
            </p>
          </div>
          <CopyTextButton
            id="copy-project-brief"
            label="Copy brief"
            text={formatProjectBriefForCopy(brief)}
          />
        </div>
      </header>

      <div className="grid min-w-0 gap-5 sm:grid-cols-2">
        {projectBriefSections.map((section) => {
          const sectionId = `project-brief-${section.toLowerCase()}`

          return (
            <div className="min-w-0" key={section}>
              <label
                className="mb-2 block text-sm font-semibold text-slate-900"
                htmlFor={sectionId}
              >
                {section}
              </label>
              <textarea
                className="min-h-32 w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                id={sectionId}
                onChange={(event) => onChange(section, event.currentTarget.value)}
                placeholder={`Add ${section.toLowerCase()} details...`}
                rows={4}
                value={brief[section]}
              />
            </div>
          )
        })}
      </div>
    </section>
  )
}
