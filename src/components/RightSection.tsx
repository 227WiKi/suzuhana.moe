interface RightSectionProps {
  children?: React.ReactNode;
  afterAbout?: React.ReactNode;
  profile?: boolean;
}

export default function RightSection({ children, afterAbout, profile = false }: RightSectionProps) {
  return (
    <div
      className={`
        h-fit w-full min-w-0 flex-col gap-4
        ${profile ? "flex lg:col-start-2 xl:col-auto" : "hidden xl:flex"}
        ${profile
          ? 'mt-4'
          : 'sticky top-4'
        }
      `}
    >

      {children}

      {afterAbout}

      <div className="text-center text-sm text-muted-foreground px-4 leading-relaxed">
        <span>
          <a
            href="https://suzuhana.moe"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-blue-500 dark:hover:text-blue-400 transition-colors font-medium"
          >
            Project Suzuhana Moe
          </a>
          <br />
          © 2026 22/7 WiKi 保留所有权利。
        </span>
      </div>
    </div>
  );
}
