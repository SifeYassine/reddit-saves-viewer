// A link that opens in a new tab
export function NewTabLink({ href, className, children }) {
  return (
    <a className={className} href={href} rel="noopener noreferrer" target="_blank">
      {children}
    </a>
  );
}
