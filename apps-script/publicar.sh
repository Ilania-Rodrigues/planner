#!/usr/bin/env bash
# Usado por .github/workflows/planilha.yml. O registro do Actions é PÚBLICO: aqui só saem nomes e avisos, nunca código nem segredo.
#   conferir: compara o que está na planilha com o repositório. Não muda nada.
#   publicar: confere, envia, cria versão nova na MESMA implantação (o endereço não muda), testa e, se quebrar, volta a versão anterior.
set -euo pipefail
MODO="${1:-conferir}"; cd "$(dirname "$0")/.."; RAIZ="$PWD"; T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
erro() { echo "::error::$*"; exit 1; }
[ -n "${CLASPRC_JSON:-}" ] || erro "Falta o segredo CLASPRC_JSON (Settings > Secrets and variables > Actions)."
[ -n "${SCRIPT_ID:-}" ] || erro "Falta o segredo SCRIPT_ID."
API="$(grep -oE 'https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec' config.js | head -1 || true)"; [ -n "$API" ] || erro "Não achei o endereço /exec em config.js."
IMPL="$(echo "$API" | sed -E 's#.*/s/([^/]+)/exec#\1#')"
printf '%s' "$CLASPRC_JSON" > "$T/.rc.json"; chmod 600 "$T/.rc.json"
prj() { mkdir -p "$1"; printf '{"scriptId":"%s","rootDir":"."}' "$SCRIPT_ID" > "$1/.clasp.json"; }
# roda o clasp sem mostrar a saída (pode trazer dados da conta); mostra só um motivo resumido
roda() { local d="$1"; shift; if ! (cd "$d" && clasp -A "$T/.rc.json" "$@") > "$T/saida" 2>&1; then
  if grep -qiE 'invalid_grant|not logged|unauthorized|401' "$T/saida"; then erro "O acesso ao Google venceu ou foi retirado. Refaça a credencial (segredo CLASPRC_JSON)."; fi
  if grep -qiE 'usersettings|Apps Script API' "$T/saida"; then erro "Ligue a API do Apps Script em https://script.google.com/home/usersettings e rode de novo."; fi
  if grep -qiE 'syntax error' "$T/saida"; then erro "O Google recusou o código por erro de sintaxe. Nada mudou no site."; fi
  erro "O comando do Google falhou em: $1."; fi; }
marca() { tr -d '\r' < "$1" | sed -E 's/[[:space:]]+$//' | sed -e :a -e '/^\n*$/{$d;N;ba' -e '}' | sha256sum | cut -d' ' -f1; }

# 1. o que está na planilha agora
prj "$T/vivo"; roda "$T/vivo" pull; shopt -s nullglob; VIVOS=("$T"/vivo/*.js "$T"/vivo/*.gs); [ ${#VIVOS[@]} -gt 0 ] || erro "Não veio nenhum código da planilha. Confira o SCRIPT_ID."
[ -z "$(find "$T/vivo" -mindepth 2 -type f -print -quit)" ] && [ -z "$(find "$T/vivo" -name '*.html' -print -quit)" ] || erro "A planilha tem arquivos que o repositório não conhece (pasta ou .html). Traga para apps-script/ antes."
AQUI=(apps-script/*.gs); [ ${#AQUI[@]} -gt 0 ] || erro "Não há nenhum .gs em apps-script/."
: > "$T/atual"; for f in "${AQUI[@]}"; do marca "$f" >> "$T/atual"; done
: > "$T/hist"; while read -r c; do while read -r a; do git show "$c:$a" > "$T/a" 2>/dev/null && marca "$T/a" >> "$T/hist"; done < <(git ls-tree --name-only "$c" apps-script/ | grep '\.gs$' || true); done < <(git log --format=%H -n 200 -- apps-script)
IGUAL=1; [ ${#VIVOS[@]} -eq ${#AQUI[@]} ] || IGUAL=0
for f in "${VIVOS[@]}"; do m="$(marca "$f")"; grep -qx "$m" "$T/atual" || IGUAL=0
  # trava: só passa por cima de código que já esteve no repositório
  grep -qx "$m" "$T/hist" || erro "$(basename "$f") na planilha tem mudança que NUNCA esteve no repositório. Copie essa versão para apps-script/ antes, para não perder. Nada foi alterado."; done
if [ "$MODO" != publicar ]; then [ $IGUAL = 1 ] && echo "Conferido: planilha e repositório estão iguais." || echo "Conferido: a planilha está com uma versão antiga do repositório. Dá para publicar com segurança."; exit 0; fi

# 2. sintaxe antes de enviar
for f in "${AQUI[@]}"; do cp "$f" "$T/s.js"; node --check "$T/s.js" 2>/dev/null || erro "$(basename "$f") tem erro de sintaxe. Nada foi alterado."; done
grep -q '"ANYONE_ANONYMOUS"' apps-script/appsscript.json && grep -q '"USER_DEPLOYING"' apps-script/appsscript.json || erro "appsscript.json sem o acesso do App da Web. Publicar assim desligaria o site. Nada foi alterado."
viva() { for i in 1 2 3 4 5 6; do curl -fsSL --max-time 40 "$API?t=$RANDOM" 2>/dev/null | grep -qE '"ok" *: *true' && return 0; sleep "${ESPERA:-5}"; done; return 1; }
roda "$T/vivo" deployments; ANTES="$(grep -F -- "$IMPL" "$T/saida" | grep -oE '@[0-9]+' | tr -d @ | head -1 || true)"; [ -n "$ANTES" ] || erro "A implantação de config.js não é deste projeto. Confira o SCRIPT_ID. Nada foi alterado."
viva || erro "O endereço da planilha já não responde bem ANTES da publicação. Resolva isso primeiro. Nada foi alterado."

# 3. envia, publica, testa
prj "$T/novo"; cp apps-script/*.gs apps-script/appsscript.json "$T/novo/"; roda "$T/novo" push -f; roda "$T/novo" deploy -i "$IMPL" -d "auto ${GITHUB_SHA:0:7}"
if viva; then echo "Publicado e respondendo. Versão anterior guardada: $ANTES."; else roda "$T/novo" deploy -i "$IMPL" -V "$ANTES" -d "volta para $ANTES"; viva && erro "O código novo não respondeu. Voltei para a versão $ANTES e o site segue funcionando. Corrija o código (ou, se ele usa uma permissão nova do Google, a dona precisa autorizar no editor)." || erro "O código novo não respondeu e a volta para a versão $ANTES também não. Precisa olhar agora."; fi
