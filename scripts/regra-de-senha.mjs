/**
 * A regra de senha do Auth, e o cadastro público desligado (0038) — num lugar
 * só, porque dois comandos ligam as duas coisas:
 *
 *     npm run instalar:usuario    na instalação, antes de criar o primeiro usuário
 *     npm run atualizar:aplicar   na atualização da v1, que nasceu sem elas
 *
 * Duas cópias da lista de símbolos seriam duas regras, e a primeira que
 * alguém mudasse deixaria as duas portas diferentes.
 *
 * O texto que a tela mostra (Configurações → Alterar Senha) explica esta
 * mesma regra: ver "A regra da senha mora no servidor" no CLAUDE.md.
 */

export const SENHA_MINIMO = 16

/** As quatro classes, no formato do Supabase: grupos separados por `:`. */
export const QUATRO_CLASSES =
  'abcdefghijklmnopqrstuvwxyz:ABCDEFGHIJKLMNOPQRSTUVWXYZ:0123456789:!@#$%^&*()_+-=[]{};\'\\\\:"|<>?,./`~'

/** O corpo do PATCH em `/v1/projects/{ref}/config/auth` da Management API. */
export const REGRA_DE_SENHA = {
  password_min_length: SENHA_MINIMO,
  password_required_characters: QUATRO_CLASSES,
  disable_signup: true,
}
