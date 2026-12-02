import { SOURCE_REPO_URL } from '@/lib/constants'

const linkClassName = 'hover:text-foreground transition-colors'

export function HomeFooter() {
  return (
    <footer className="text-muted-foreground flex items-center justify-center gap-5 px-4 pt-20 pb-16 text-[13px] leading-[18px] font-medium">
      <a
        href="https://x.com/MananTank_"
        target="_blank"
        rel="noopener noreferrer"
        className={linkClassName}
      >
        Manan Tank
      </a>
      <a
        href={SOURCE_REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClassName}
      >
        GitHub
      </a>
    </footer>
  )
}
