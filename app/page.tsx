'use client'

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowUpRight, BriefcaseBusiness, CalendarDays, Check, ChevronRight, ClipboardList, Compass, LayoutGrid, Plus, Search, UserRound, X } from 'lucide-react'
import { analyze, emptyApplication, emptyProfile, platforms, positionSections, safeUrl, statuses, today, type Application, type Profile, type Status } from './model'

type Store = { applications: Application[]; profile: Profile }
const storageKey = 'rota-workspace-v1'
const defaultStore: Store = { applications: [], profile: emptyProfile }

function dateLabel(date: string) {
  return date ? new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(date + 'T00:00:00Z')) : '—'
}

function Drawer({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])
  return <dialog ref={dialog} className="overlay" aria-label={label} onCancel={event => { event.preventDefault(); onClose() }}><section className="drawer">{children}</section></dialog>
}

export default function Dashboard() {
  const [store, setStore] = useState(defaultStore)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [view, setView] = useState<'list' | 'profile'>('list')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [platformFilter, setPlatformFilter] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [draft, setDraft] = useState<Application | null>(null)
  const [profile, setProfile] = useState(emptyProfile)
  const [message, setMessage] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [eventText, setEventText] = useState('')
  const [detailTab, setDetailTab] = useState<'history' | 'analysis'>('history')

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey)
      if (saved) {
        const parsed: Store = JSON.parse(saved)
        setStore(parsed)
        setProfile(parsed.profile)
      }
      setReady(true)
    } catch {
      setError('Kayıtlı veriler açılamadı. Tarayıcı depolama ayarlarını kontrol et.')
    }
  }, [])

  function persist(next: Store) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      setStore(next)
      setError('')
      return true
    } catch {
      setError('Değişiklik kaydedilemedi. Tarayıcı depolama alanını kontrol et.')
      return false
    }
  }

  function showApplication(id: string) {
    setSelectedId(id)
    setEventDate(today())
    setEventText('')
    setDetailTab('history')
    setMessage('')
  }

  function saveApplication(event: FormEvent) {
    event.preventDefault()
    if (!draft || !draft.company.trim() || !draft.role.trim()) return
    const previous = store.applications.find(item => item.id === draft.id)
    const changes = previous && previous.status === draft.status ? [] : [{
      id: crypto.randomUUID(),
      date: draft.status === 'Başvuruldu' && draft.date ? draft.date : today(),
      text: previous ? previous.status + ' → ' + draft.status : 'Durum: ' + draft.status,
    }]
    const application = { ...draft, company: draft.company.trim(), role: draft.role.trim(), id: draft.id || crypto.randomUUID(), history: [...draft.history, ...changes] }
    const applications = previous
      ? store.applications.map(item => item.id === application.id ? application : item)
      : [application, ...store.applications]
    if (persist({ ...store, applications })) {
      setDraft(null)
      showApplication(application.id)
    }
  }

  const selected = store.applications.find(item => item.id === selectedId)
  const visible = store.applications.filter(item =>
    (!statusFilter || item.status === statusFilter) &&
    (!platformFilter || item.platform === platformFilter) &&
    (item.company + ' ' + item.role).toLocaleLowerCase('tr').includes(query.trim().toLocaleLowerCase('tr')),
  )
  const upcoming = store.applications.filter(item => item.nextDate >= today() && !['Ret', 'Geri çekildi'].includes(item.status))
    .sort((a, b) => a.nextDate.localeCompare(b.nextDate))

  function saveEvent(event: FormEvent) {
    event.preventDefault()
    if (!selected || !eventText.trim() || !eventDate) return
    const entry = { id: crypto.randomUUID(), date: eventDate, text: eventText.trim() }
    const applications = store.applications.map(item => item.id === selected.id ? { ...item, history: [...item.history, entry] } : item)
    if (persist({ ...store, applications })) setEventText('')
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><span><Compass size={22} /></span>Rota<span className="dot">.</span></div>
        <nav aria-label="Ana menü">
          <button className={view === 'list' ? 'active' : ''} onClick={() => { setView('list'); setSelectedId(''); setMessage('') }}><LayoutGrid size={18} /> Başvurular</button>
          <button className={view === 'profile' ? 'active' : ''} onClick={() => { setView('profile'); setSelectedId(''); setMessage('') }}><UserRound size={18} /> Profilim</button>
        </nav>
        <div className="account"><span><UserRound size={17} /></span><div><strong>{store.profile.name || 'Kişisel alan'}</strong><small>Bu tarayıcıya kayıtlı</small></div></div>
      </aside>
      <main>
        <header className="top"><span>Kariyer alanı</span><ChevronRight size={15} /><strong>{view === 'profile' ? 'Profilim' : 'Başvurular'}</strong></header>
        <div className="content">
          {error && <p role="alert" className="error">{error}</p>}
          {view === 'profile' ? <>
            <div className="page-head"><div><h1>Profilim</h1><p>İlanları değerlendirirken kullanacağın beceri ve kariyer bilgileri.</p></div></div>
            <form className="panel form profile" onSubmit={event => { event.preventDefault(); if (persist({ ...store, profile })) setMessage('Profil kaydedildi.') }}>
              <label>Adın<input value={profile.name} onChange={event => setProfile({ ...profile, name: event.target.value })} /></label>
              <label>Beceriler <small>Virgülle ayır</small><textarea placeholder="React, SQL, proje yönetimi" value={profile.skills} onChange={event => setProfile({ ...profile, skills: event.target.value })} /></label>
              <label>Deneyim<textarea value={profile.experience} onChange={event => setProfile({ ...profile, experience: event.target.value })} /></label>
              <label>Hedef roller ve çalışma tercihleri<textarea value={profile.preferences} onChange={event => setProfile({ ...profile, preferences: event.target.value })} /></label>
              <div className="actions"><button disabled={!ready} className="primary">Profili kaydet</button><span role="status">{message}</span></div>
            </form>
          </> : <>
            <div className="page-head"><div><h1>Başvurular</h1><p>İlanlarını, görüşmelerini ve sonraki adımlarını takip et.</p></div><button className="primary" disabled={!ready} onClick={() => setDraft({ ...emptyApplication })}><Plus size={19} /> Başvuru ekle</button></div>
            <div className="stats">
              {[
                { label: 'Toplam başvuru', value: store.applications.filter(item => item.date || item.status !== 'Kaydedildi').length, Icon: BriefcaseBusiness, style: 'violet' },
                { label: 'Görüşme aşamasında', value: store.applications.filter(item => item.status === 'Görüşme').length, Icon: UserRound, style: 'green' },
                { label: 'Yaklaşan takip', value: upcoming.length, Icon: CalendarDays, style: 'amber' },
              ].map(({ label, value, Icon, style }) => <div className="panel stat" key={label}><span className={'icon ' + style}><Icon size={20} /></span><div><p>{label}</p><strong>{value}</strong></div></div>)}
            </div>
            <section className="panel records"><div className="section-head"><h2>Başvuru listesi</h2><span>{visible.length} kayıt</span></div>
              <div className="filters">
                <label className="search"><Search size={17} /><input aria-label="Başvuru ara" placeholder="Şirket veya pozisyon ara" value={query} onChange={event => setQuery(event.target.value)} /></label>
                <select aria-label="Durum filtresi" value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="">Tüm durumlar</option>{statuses.map(status => <option key={status}>{status}</option>)}</select>
                <select aria-label="Platform filtresi" value={platformFilter} onChange={event => setPlatformFilter(event.target.value)}><option value="">Tüm platformlar</option>{platforms.map(platform => <option key={platform}>{platform}</option>)}</select>
              </div>
              <div className="table-wrap"><table><thead><tr><th>Şirket / Pozisyon</th><th>Platform</th><th>Başvuru tarihi</th><th>Durum</th><th><span className="sr-only">Detay</span></th></tr></thead>
                <tbody>{visible.map(item => <tr key={item.id}><td><button className="record-link" onClick={() => showApplication(item.id)}><strong>{item.company}</strong><small>{item.role}</small></button></td><td>{item.platform}</td><td>{dateLabel(item.date)}</td><td><span className={'badge status-' + statuses.indexOf(item.status)}>{item.status}</span></td><td><button className="icon-button" aria-label={item.company + ' detayını aç'} onClick={() => showApplication(item.id)}><ChevronRight size={18} /></button></td></tr>)}</tbody>
              </table></div>
              {!visible.length && <div className="empty"><span className="icon violet"><ClipboardList size={24} /></span><h3>{store.applications.length ? 'Eşleşen kayıt yok' : 'Henüz kayıt yok'}</h3><p>{store.applications.length ? 'Arama metnini veya filtreleri değiştir.' : 'İlgilendiğin bir ilanı kaydet ve süreci buradan takip et.'}</p></div>}
            </section>
            <section className="panel follow"><div className="section-head"><h2><CalendarDays size={19} /> Yaklaşan takipler</h2></div>
              {upcoming.length ? upcoming.map(item => <button className="follow-row" key={item.id} onClick={() => showApplication(item.id)}><strong>{item.company} · {item.role}</strong><span>{dateLabel(item.nextDate)}</span></button>) : <p>Planlanmış takip veya görüşme yok.</p>}
            </section>
          </>}
        </div>
      </main>
      {selected && !draft && <Drawer label="Başvuru detayı" onClose={() => setSelectedId('')}>
        <div className="drawer-head"><div><span className={'badge status-' + statuses.indexOf(selected.status)}>{selected.status}</span><h2>{selected.role}</h2><p>{selected.company}</p></div><button autoFocus className="icon-button" aria-label="Kapat" onClick={() => setSelectedId('')}><X size={22} /></button></div>
          <div className="details"><div><small>Platform</small><strong>{selected.platform}</strong></div><div><small>Başvuru tarihi</small><strong>{dateLabel(selected.date)}</strong></div><div><small>Sonraki takip</small><strong>{dateLabel(selected.nextDate)}</strong></div></div>
          <div className="actions"><button className="secondary" onClick={() => setDraft(selected)}>Düzenle</button>{safeUrl(selected.url) && <a href={safeUrl(selected.url)} target="_blank" rel="noreferrer">İlanı aç <ArrowUpRight size={15} /></a>}</div>
          <div className="tabs"><button className={detailTab === 'history' ? 'active' : ''} onClick={() => setDetailTab('history')}>Süreç geçmişi</button><button className={detailTab === 'analysis' ? 'active' : ''} onClick={() => setDetailTab('analysis')}>Analiz</button></div>
          {detailTab === 'history' ? <>
            <ol className="timeline">{[...selected.history].reverse().sort((a, b) => b.date.localeCompare(a.date)).map(entry => <li key={entry.id}><time dateTime={entry.date}>{dateLabel(entry.date)}</time><p>{entry.text}</p></li>)}</ol>
            <form className="form" onSubmit={saveEvent}><label>Görüşme veya süreç notu<textarea required value={eventText} onChange={event => setEventText(event.target.value)} /></label><label>Olay tarihi<input type="date" required value={eventDate} onChange={event => setEventDate(event.target.value)} /></label><button className="secondary">Geçmişe ekle</button></form>
          </> : <div className="analysis">
            <section><h3>Şirket araştırması</h3><p>{selected.companyInfo || 'Şirket hakkında henüz araştırma notu eklenmedi.'}</p>{safeUrl(selected.source) && <a href={safeUrl(selected.source)} target="_blank" rel="noreferrer">Şirket kaynağı <ArrowUpRight size={15} /></a>}</section>
            <section><h3>Pozisyon</h3>{positionSections(selected.description).length ? positionSections(selected.description).map(({ title, text }, index) => <div className="position-section" key={title + index}><h4>{title}</h4><p>{text}</p></div>) : <p>Pozisyonu değerlendirmek için ilan metnini ekle.</p>}</section>
            <section><h3>Beceri uyumu</h3>{selected.description && store.profile.skills.trim() ? <><p>Profilindeki becerilerin ilan metninde geçip geçmediği kontrol edilir.</p><ul className="matches">{analyze(selected.description, store.profile.skills).map(({ skill, mentioned }) => <li key={skill}><strong>{skill}</strong><span>{mentioned ? <><Check size={15} /> İlanda geçiyor</> : 'İlanda bulunamadı'}</span></li>)}</ul></> : <p>Karşılaştırma için ilan metnini ve profil becerilerini ekle.</p>}</section>
          </div>}
          {error && <p className="error" role="alert">{error}</p>}
      </Drawer>}
      {draft && <Drawer label={draft.id ? 'Başvuruyu düzenle' : 'Başvuru ekle'} onClose={() => setDraft(null)}>
        <div className="drawer-head"><h2>{draft.id ? 'Başvuruyu düzenle' : 'Başvuru ekle'}</h2><button className="icon-button" aria-label="Kapat" onClick={() => setDraft(null)}><X size={22} /></button></div>
          <form className="form" onSubmit={saveApplication}>
            <div className="form-grid"><label>Şirket<input autoFocus required value={draft.company} onChange={event => setDraft({ ...draft, company: event.target.value })} /></label><label>Pozisyon<input required value={draft.role} onChange={event => setDraft({ ...draft, role: event.target.value })} /></label>
            <label>Platform<select value={draft.platform} onChange={event => setDraft({ ...draft, platform: event.target.value })}>{platforms.map(platform => <option key={platform}>{platform}</option>)}</select></label>
            <label>Durum<select value={draft.status} onChange={event => setDraft({ ...draft, status: event.target.value as Status })}>{statuses.map(status => <option key={status}>{status}</option>)}</select></label>
            <label>Başvuru tarihi<input required={draft.status === 'Başvuruldu'} type="date" value={draft.date} onChange={event => setDraft({ ...draft, date: event.target.value })} /></label>
            <label>Sonraki takip / görüşme<input type="date" value={draft.nextDate} onChange={event => setDraft({ ...draft, nextDate: event.target.value })} /></label></div>
            <label>İlan bağlantısı<input type="url" value={draft.url} onChange={event => setDraft({ ...draft, url: event.target.value })} /></label>
            <label>İlan metni<textarea rows={5} value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })} /></label>
            <label>Şirket araştırma notu<textarea value={draft.companyInfo} onChange={event => setDraft({ ...draft, companyInfo: event.target.value })} /></label>
            <label>Şirket kaynağı<input type="url" value={draft.source} onChange={event => setDraft({ ...draft, source: event.target.value })} /></label>
            {error && <p className="error" role="alert">{error}</p>}
            <div className="actions"><button className="primary">Kaydet</button><button className="secondary" type="button" onClick={() => setDraft(null)}>Vazgeç</button></div>
          </form>
      </Drawer>}
    </div>
  )
}
