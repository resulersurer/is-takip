export const statuses = ['Kaydedildi', 'Başvuruldu', 'Görüşme', 'Teklif', 'Ret', 'Geri çekildi'] as const
export type Status = typeof statuses[number]
export const platforms = ['LinkedIn', 'Kariyer.net', 'Indeed', 'Şirket sitesi', 'Referans', 'Diğer']

export type Entry = { id: string; date: string; text: string }
export type Application = {
  id: string; company: string; role: string; platform: string; date: string
  status: Status; url: string; description: string; companyInfo: string
  source: string; nextDate: string; history: Entry[]
}
export type Profile = { name: string; skills: string; experience: string; preferences: string }
export const emptyProfile: Profile = { name: '', skills: '', experience: '', preferences: '' }
export const emptyApplication: Application = {
  id: '', company: '', role: '', platform: platforms[0], date: '', status: 'Kaydedildi',
  url: '', description: '', companyInfo: '', source: '', nextDate: '', history: [],
}

export function today() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Istanbul' }).format(new Date())
}

function normalize(value: string) {
  return value.normalize('NFC').toLowerCase().replace(/ı/g, 'i').replace(/i\u0307/g, 'i')
}

export function analyze(description: string, skills: string) {
  const normalizeTokens = (value: string) => normalize(value).match(/[\p{L}\p{N}+#.]+/gu)?.map(token => token.replace(/\.+$/, '')).join(' ') ?? ''
  const listing = ' ' + normalizeTokens(description) + ' '
  const profileSkills = [...new Set(skills.split(/[,;\n]+/).map(skill => skill.trim()).filter(Boolean))]
  return profileSkills.map(skill => ({ skill, mentioned: listing.includes(' ' + normalizeTokens(skill) + ' ') }))
}

export function safeUrl(value: string) {
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}

const sectionHeadings = [
  { title: 'Sorumluluklar', pattern: /^(sorumluluklar|görev tanımı|neler yapacaksın|responsibilities|what you.ll do)$/i },
  { title: 'Gereksinimler', pattern: /^(gereksinimler|aranan nitelikler|nitelikler|requirements|qualifications|what you bring)$/i },
  { title: 'Çalışma koşulları', pattern: /^(çalışma koşulları|yan haklar|sunduklarımız|benefits|what we offer)$/i },
]

export function positionSections(description: string) {
  const sections: { title: string; lines: string[] }[] = [{ title: 'İlan özeti', lines: [] }]
  let current = sections[0]
  for (const line of description.split(/\r?\n/)) {
    const heading = line.trim().replace(/^#+\s*/, '').replace(/:\s*$/, '')
    const match = sectionHeadings.find(section => section.pattern.test(heading))
    if (match) {
      current = { title: match.title, lines: [] }
      sections.push(current)
    } else {
      current.lines.push(line)
    }
  }
  return sections
    .map(section => ({ title: section.title, text: section.lines.join('\n').trim() }))
    .filter(section => section.text)
}
