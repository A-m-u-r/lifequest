/** Шаблон письма с кодом подтверждения. */
export function authCodeTemplate(code: string, action: string): string {
  return `
    <div style="font-family:sans-serif">
      <h2>LifeQuest</h2>
      <p>${action}</p>
      <p style="font-size:28px;font-weight:700;letter-spacing:6px">${code}</p>
      <p>Код действует 30 минут.</p>
    </div>`;
}
