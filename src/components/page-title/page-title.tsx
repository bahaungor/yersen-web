const APP_NAME = 'YERSEN'; // Change the brand here only

// <PageTitle>Login</PageTitle> → "Login – YERSEN"
export function PageTitle({ children }: { children?: string }) {
  return <title>{children ? `${children} – ${APP_NAME}` : APP_NAME}</title>;
}