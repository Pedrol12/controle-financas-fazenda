// Monta o SQL que aplica CASEIRO_INICIAL_CENTAVOS (do .dev.vars) enquanto só existe a linha inicial zerada.
// Um valor definido na tela (inclusive zero) nunca é sobrescrito.
export function sqlDoCaseiroInicial(textoDevVars) {
  const m = /^\s*CASEIRO_INICIAL_CENTAVOS\s*=\s*["']?(\d{1,10})["']?\s*$/m.exec(textoDevVars);
  const centavos = m ? Number(m[1]) : 0;
  if (centavos < 1 || centavos > 1_000_000_000) return null;
  return "UPDATE caseiro_valores SET valor_centavos = " + centavos + " WHERE valor_centavos = 0 AND escolhido = 0 AND (SELECT COUNT(*) FROM caseiro_valores) = 1";
}
