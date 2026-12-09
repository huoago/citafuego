export function FreeStudioDesign({ sku }: { sku: string }) {
  return <form action={'/shop/design/' + sku} method="post" className="adminForm">
    <label>Nombre o título<input name="recipient" maxLength={42} required /></label>
    <label>Dedicatoria<textarea name="message" maxLength={180} rows={4} required /></label>
    <label>Fecha o lugar (opcional)<input name="date" maxLength={32} /></label>
    <label>Estilo<select name="style">
      <option value="calido">Cálido</option><option value="nocturno">Nocturno</option><option value="botanico">Botánico</option>
    </select></label>
    <button className="ctaButton" type="submit">Descargar diseño SVG gratis</button>
  </form>;
}
