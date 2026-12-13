#!/usr/bin/env bash
# PostToolUse (Write|Edit): AVISA (exit 2) cuando, tras tocar un archivo de
# .github/workflows/, `make ci-lint` falla. Es la mitad local del guardarraíl:
# el mismo comando que ejecuta el trabajo `lint-workflows` de ci.yml.
#
# AVISA, NO BLOQUEA. En PostToolUse la herramienta ya ha escrito el archivo, así
# que el exit 2 no deshace nada: solo le pone el mensaje delante a quien escribió.
#
# ESTO ES UNA RED, NO UN CANDADO. Lo que NO ve:
#   - Lo que se cambie fuera de Claude (el editor, `sed`, un `git merge`).
#   - Que el workflow haga lo que debe: actionlint mira la forma, no ejecuta nada.
# `make ci-lint` revisa todos los workflows, así que el fallo puede venir de un
# archivo distinto del que se acaba de tocar: la salida dice cuál.
set -uo pipefail

entrada=$(cat)

archivo=$(printf '%s' "$entrada" | jq -r '.tool_response.filePath // .tool_input.file_path // empty')
[ -n "$archivo" ] || exit 0

proyecto="${CLAUDE_PROJECT_DIR:-$(pwd)}"

# Solo .github/workflows/.
case "$archivo" in
  "$proyecto"/.github/workflows/*) ;;
  *) exit 0 ;;
esac

# Si falla también por otra causa (Docker parado, sin la imagen), la salida lo dice.
salida=$(make -s -C "$proyecto" ci-lint 2>&1) && exit 0

{
  echo "AVISO de workflow-valido.sh: \`make ci-lint\` falla tras tocar ${archivo#"$proyecto"/}."
  echo "Qué dijo:"
  # Sin los códigos de color de actionlint.
  printf '%s\n' "$salida" | sed -E 's/\x1B\[[0-9;]*m//g'
  echo "Qué hacer: arréglalo antes de subirlo. Esto avisa, no bloquea."
} >&2
exit 2
