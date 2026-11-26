export function Icon({ name, size = 22, ...props }: { name: string; size?: number; className?: string }) {
  const paths: Record<string, React.ReactNode> = {
    sprout: <><path d="M12 21V11M12 15C4 16 3 10 3 7c7-1 10 2 9 8ZM12 11c0-6 3-9 9-8 0 6-3 9-9 8Z" /></>,
    book: <><path d="M12 5v15M3 4c4-1 6 0 9 2 3-2 5-3 9-2v15c-4-1-7 0-9 1-2-1-5-2-9-1Z"/><path d="m6 8 3 1m6 0 3-1m-12 5 3 1m6 0 3-1"/></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5m-13-11 2 2 4-4"/></>,
    pen: <><path d="m4 16-1 5 5-1L20 8l-4-4Zm10-10 4 4M3 21h18"/></>,
    home: <><path d="m3 10 9-7 9 7v11h-6v-7H9v7H3Z"/></>,
    map: <><path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2Zm6-2v15m6-12v15"/></>,
    chart: <><path d="M4 3v18h17M8 16v-4m5 4V8m5 8V5"/></>,
    arrow: <path d="M4 12h16m-6-6 6 6-6 6"/>,
    chevron: <path d="m9 5 7 7-7 7"/>,
    back: <path d="m14 5-7 7 7 7"/>,
    check: <path d="m5 12 4 4L20 5"/>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    settings: <><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3"/><circle cx="16" cy="17" r="3"/></>,
    star: <path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>,
    bulb: <><path d="M9 18h6m-5 3h4M8 14c-6-7 2-15 8-10 4 4 1 8-1 10v1H9v-1Z"/></>,
    cup: <><path d="m5 4 2 16h10l2-16Zm0 4h14M9 1h6"/></>,
    refresh: <><path d="M20 7a9 9 0 0 0-15-2L2 8m0-5v5h5M4 17a9 9 0 0 0 15 2l3-3m0 5v-5h-5"/></>,
    lock: <><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v2"/></>,
    close: <path d="m6 6 12 12M6 18 18 6"/>,
    download: <><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></>,
    cloud: <><path d="M7 17a5 5 0 1 1 0-10 6 6 0 0 1 11 1 4 4 0 0 1 0 9"/><path d="m9 18 2 2 5-5"/></>,
    info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/></>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name] || paths.book}</svg>
}

export function GardenArt({ small = false }: { small?: boolean }) {
  return <svg className={small ? 'garden-art small' : 'garden-art'} viewBox="0 0 480 350" fill="none" role="img" aria-label="펼친 책에서 초록 새싹이 자라는 그림">
    <circle cx="260" cy="164" r="132" fill="#E4ECD9"/><circle cx="380" cy="63" r="23" fill="#F5CF77"/>
    <path d="M83 224c-33-35-38-75-15-100 28 7 41 38 37 72" fill="#B8C9A3"/><path d="M91 222 73 153" stroke="#819769" strokeWidth="2"/>
    <path d="M394 245c-8-43 4-77 31-87 24 32 9 70-19 93" fill="#A6B98F"/><path d="m404 245 18-62" stroke="#6B8757" strokeWidth="2"/>
    <ellipse cx="249" cy="293" rx="169" ry="16" fill="#CBD9BD"/>
    <path d="m70 241 161-37 176 35-7 45-163 25-157-36Z" fill="#275F4D"/>
    <path d="M87 216c51-16 102-15 149 12 48-28 100-30 155-16l9 62c-61-13-111-7-163 22-46-26-96-30-157-17Z" fill="#FEFCF0"/>
    <path d="M236 228v68m0-68c-47-27-98-28-149-12l-7 63c61-13 111-9 157 17m-1-68c48-28 100-30 155-16l9 62c-61-13-111-7-163 22" stroke="#CCCEB8" strokeWidth="2"/>
    <path d="m105 234 95 13m-98 0 99 14m-101 1 100 14m71-30 96-15m-94 29 96-15m-94 28 97-14" stroke="#D6D9C5" strokeWidth="3" strokeLinecap="round"/>
    <path d="M238 226c0-47 10-78 2-119" stroke="#3E7350" strokeWidth="6" strokeLinecap="round"/>
    <path d="M242 171c-59 6-80-33-72-65 48-2 78 27 72 65Z" fill="#6C995D"/>
    <path d="M244 145c-4-48 27-81 69-73 0 47-29 77-69 73Z" fill="#3C7452"/>
    <path d="m243 166-49-37m53 11 43-43" stroke="#B7CF98" strokeWidth="2" strokeLinecap="round"/>
    <path d="m123 87 4 9 10 3-10 3-4 10-3-10-10-3 10-3Zm218 104 3 6 7 2-7 2-3 7-2-7-7-2 7-2Z" fill="#C5A45A"/>
    <circle cx="322" cy="37" r="4" fill="#87A471"/><circle cx="144" cy="177" r="4" fill="#E6B95C"/>
    <path d="m338 297 19-22 9 5-17 23Z" fill="#DD9E78"/>
  </svg>
}
