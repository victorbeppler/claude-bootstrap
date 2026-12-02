#!/usr/bin/env node
// Instala as skills do claude-bootstrap em <projeto>/.claude/skills ou em ~/.claude/skills,
// e, opcionalmente, plugins de terceiros (extras) pelo sistema de plugins do Claude Code.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILLS_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'skills');
const AVAILABLE = readdirSync(SKILLS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

// Extras: plugins de terceiros, instalados com `claude plugin marketplace add` + `claude plugin
// install` (não são copiados para este repositório, então recebem as atualizações do autor).
// `sparse` limita o clone do marketplace às pastas que o plugin usa.
const EXTRAS = {
  hallmark: {
    repo: 'Nutlope/hallmark',
    plugin: 'hallmark@hallmark',
    sparse: ['.claude-plugin', 'skills'],
    resumo: 'design de páginas novas sem cara de IA',
    requer: 'Node 18+; Chrome e puppeteer-core para as checagens no navegador',
  },
  taste: {
    repo: 'Leonxlnx/taste-skill',
    plugin: 'taste-skill@taste-skill',
    sparse: ['.claude-plugin', 'skills'],
    resumo: 'sites institucionais conferidos num navegador real',
    requer: 'Node 22+ e Chrome, Edge ou Chromium',
  },
  impeccable: {
    repo: 'pbakaus/impeccable',
    plugin: 'impeccable@impeccable',
    sparse: ['.claude-plugin', 'plugin'],
    resumo: '24 comandos de design (audit, critique, polish...) para interfaces existentes',
    requer: 'baixa o próprio binário em ~/.impeccable/bin na primeira edição de UI',
    hooks: 'no início da sessão, a cada Edit/Write e no fim de cada turno',
  },
  'ui-ux-pro-max': {
    repo: 'nextlevelbuilder/ui-ux-pro-max-skill',
    plugin: 'ui-ux-pro-max@ui-ux-pro-max-skill',
    sparse: ['.claude-plugin', '.claude'],
    resumo: 'banco de estilos, paletas, fontes e guias por stack (7 skills)',
    requer: 'Python 3',
  },
};
const EXTRA_NAMES = Object.keys(EXTRAS);

const HELP = `claude-bootstrap — instala skills do Claude Code

Uso:
  npx github:victorbeppler/claude-bootstrap [destino] [opções]

Argumentos:
  destino              Pasta do projeto (padrão: diretório atual).
                       As skills vão para <destino>/.claude/skills/

Opções:
  -g, --global         Instala em ~/.claude/skills/ (vale para todos os projetos)
  -o, --only <lista>   Só estas skills, separadas por vírgula (padrão: todas)
  -f, --force          Sobrescreve skills que já existem no destino
  -e, --extras <lista> Também instala plugins de terceiros (ou "all"), via Claude Code.
                       Sem --global, ficam declarados em <destino>/.claude/settings.json
                       e o time recebe o convite para instalar ao abrir o projeto
      --no-skills      Não copia as skills; só instala os extras
  -l, --list           Lista as skills e os extras disponíveis
  -h, --help           Mostra esta ajuda

Skills disponíveis: ${AVAILABLE.join(', ')}
Extras disponíveis: ${EXTRA_NAMES.join(', ')}
`;

function parseArgs(argv) {
  const opts = {
    target: process.cwd(),
    global: false,
    only: AVAILABLE,
    force: false,
    extras: [],
    skills: true,
  };
  const list = (flag, value) => {
    if (!value) fail(`${flag} precisa de uma lista separada por vírgula`);
    return value.split(',').map((s) => s.trim()).filter(Boolean);
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    switch (arg) {
      case '-g':
      case '--global':
        opts.global = true;
        break;
      case '-o':
      case '--only':
        opts.only = list(arg, argv[++i]);
        break;
      case '-f':
      case '--force':
        opts.force = true;
        break;
      case '-e':
      case '--extras': {
        const names = list(arg, argv[++i]);
        opts.extras = names.includes('all') ? EXTRA_NAMES : names;
        break;
      }
      case '--no-skills':
        opts.skills = false;
        break;
      case '-l':
      case '--list':
        printList();
        process.exit(0);
      case '-h':
      case '--help':
        console.log(HELP);
        process.exit(0);
      default:
        if (arg.startsWith('-')) fail(`opção desconhecida: ${arg}`);
        opts.target = resolve(arg);
    }
  }
  return opts;
}

function printList() {
  console.log('Skills (copiadas para .claude/skills):');
  for (const name of AVAILABLE) console.log(`  ${name}`);
  console.log('\nExtras (--extras, plugins de terceiros):');
  for (const [name, e] of Object.entries(EXTRAS)) {
    console.log(`  ${name.padEnd(14)} ${e.resumo}`);
    console.log(`  ${''.padEnd(14)} github.com/${e.repo} · requer: ${e.requer}`);
    if (e.hooks) console.log(`  ${''.padEnd(14)} ⚠ roda hooks ${e.hooks}`);
  }
}

function fail(message) {
  console.error(`✖ ${message}\n`);
  console.error(HELP);
  process.exit(1);
}

const opts = parseArgs(process.argv.slice(2));

const unknown = opts.only.filter((name) => !AVAILABLE.includes(name));
if (unknown.length) fail(`skill inexistente: ${unknown.join(', ')}`);

const unknownExtras = opts.extras.filter((name) => !EXTRAS[name]);
if (unknownExtras.length) fail(`extra inexistente: ${unknownExtras.join(', ')}`);

if (!opts.skills && !opts.extras.length) fail('--no-skills sem --extras não instala nada');

if (!opts.global && !existsSync(opts.target)) fail(`destino não existe: ${opts.target}`);

let installed = 0;
if (opts.skills) {
  const dest = opts.global
    ? join(homedir(), '.claude', 'skills')
    : join(opts.target, '.claude', 'skills');
  mkdirSync(dest, { recursive: true });

  console.log(`→ Instalando skills em ${dest}\n`);

  for (const name of opts.only) {
    const to = join(dest, name);
    if (existsSync(to)) {
      if (!opts.force) {
        console.log(`  ⏭  ${name} (já existe — use --force para sobrescrever)`);
        continue;
      }
      rmSync(to, { recursive: true, force: true });
    }
    cpSync(join(SKILLS_DIR, name), to, { recursive: true });
    console.log(`  ✔  ${name}`);
    installed++;
  }

  console.log(`\n${installed} skill(s) instalada(s).`);
}

const extrasOk = opts.extras.length ? installExtras() : 0;
if (extrasOk < opts.extras.length) process.exitCode = 1;

if (installed || extrasOk) {
  console.log(`
Próximos passos:
  1. Abra o Claude Code na raiz do projeto:   claude${extrasOk ? `
     (confira os extras com /plugin)` : ''}
  2. Use o modelo e esforço máximos:          /model opus   e   /effort max
  3. Rode a skill:                            /bootstrap
`);
}

function installExtras() {
  const scope = opts.global ? 'user' : 'project';
  const cwd = opts.global ? process.cwd() : opts.target;
  const isWindows = process.platform === 'win32';
  const commands = opts.extras.map((name) => {
    const e = EXTRAS[name];
    return [
      name,
      ['plugin', 'marketplace', 'add', e.repo, '--scope', scope, '--sparse', ...e.sparse],
      ['plugin', 'install', e.plugin, '--scope', scope],
    ];
  });

  console.log(`\n→ Instalando extras (escopo ${scope}${opts.global ? '' : `, em ${cwd}`})\n`);
  for (const name of opts.extras) {
    if (EXTRAS[name].hooks) console.log(`  ⚠  ${name} roda hooks ${EXTRAS[name].hooks}`);
  }

  const probe = spawnSync('claude', ['--version'], { stdio: 'ignore', shell: isWindows });
  if (probe.error || probe.status !== 0) {
    console.log('\n  ✖ Comando `claude` não encontrado no PATH. Rode manualmente:\n');
    if (!opts.global) console.log(`    cd ${cwd}`);
    for (const [, add, install] of commands) {
      console.log(`    claude ${add.join(' ')}`);
      console.log(`    claude ${install.join(' ')}`);
    }
    return 0;
  }

  let ok = 0;
  for (const [name, add, install] of commands) {
    console.log(`\n  · ${name}`);
    const run = (args) =>
      spawnSync('claude', args, { cwd, stdio: 'inherit', shell: isWindows }).status === 0;
    if (run(add) && run(install)) ok++;
    else console.log(`  ✖ ${name} falhou (veja a mensagem acima)`);
  }
  console.log(`\n${ok} extra(s) instalado(s).`);
  return ok;
}
