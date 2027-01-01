import type { BundledLanguage } from 'shiki';

type Language = {
    endings: string[];
    grammar: BundledLanguage;
    data?: true;
    grammarsByEnding?: Record<string, BundledLanguage>;
};

// Kept to what is common: a file whose language is not here still has its lines counted and shown.
const LANGUAGES: Record<string, Language> = {
    JavaScript: {
        endings: ['.js', '.mjs', '.cjs', '.jsx'],
        grammar: 'javascript',
        grammarsByEnding: { '.jsx': 'jsx' },
    },
    TypeScript: {
        endings: ['.ts', '.mts', '.cts', '.tsx'],
        grammar: 'typescript',
        grammarsByEnding: { '.tsx': 'tsx' },
    },
    Python: { endings: ['.py', '.pyi'], grammar: 'python' },
    Go: { endings: ['.go'], grammar: 'go' },
    Rust: { endings: ['.rs'], grammar: 'rust' },
    Java: { endings: ['.java'], grammar: 'java' },
    Kotlin: { endings: ['.kt', '.kts'], grammar: 'kotlin' },
    Swift: { endings: ['.swift'], grammar: 'swift' },
    'C#': { endings: ['.cs'], grammar: 'csharp' },
    C: { endings: ['.c', '.h'], grammar: 'c' },
    'C++': { endings: ['.cc', '.cpp', '.cxx', '.hpp', '.hh'], grammar: 'cpp' },
    PHP: { endings: ['.php'], grammar: 'php' },
    Ruby: { endings: ['.rb', '.rake', 'Gemfile', 'Rakefile'], grammar: 'ruby' },
    Elixir: { endings: ['.ex', '.exs'], grammar: 'elixir' },
    Scala: { endings: ['.scala'], grammar: 'scala' },
    Dart: { endings: ['.dart'], grammar: 'dart' },
    Haskell: { endings: ['.hs'], grammar: 'haskell' },
    Nix: { endings: ['.nix'], grammar: 'nix' },
    Solidity: { endings: ['.sol'], grammar: 'solidity' },
    Zig: { endings: ['.zig'], grammar: 'zig' },
    Lua: { endings: ['.lua'], grammar: 'lua' },
    Shell: { endings: ['.sh', '.bash', '.zsh'], grammar: 'bash' },
    SQL: { endings: ['.sql'], grammar: 'sql' },
    HTML: { endings: ['.html', '.htm'], grammar: 'html' },
    CSS: {
        endings: ['.css', '.scss', '.sass', '.less'],
        grammar: 'css',
        grammarsByEnding: { '.scss': 'scss', '.sass': 'sass', '.less': 'less' },
    },
    Vue: { endings: ['.vue'], grammar: 'vue' },
    Svelte: { endings: ['.svelte'], grammar: 'svelte' },
    Blade: { endings: ['.blade.php'], grammar: 'blade' },
    Markdown: { endings: ['.md', '.mdx'], grammar: 'markdown', data: true, grammarsByEnding: { '.mdx': 'mdx' } },
    JSON: { endings: ['.json', '.jsonc'], grammar: 'json', data: true, grammarsByEnding: { '.jsonc': 'jsonc' } },
    YAML: { endings: ['.yml', '.yaml'], grammar: 'yaml', data: true },
    TOML: { endings: ['.toml'], grammar: 'toml', data: true },
    XML: { endings: ['.xml'], grammar: 'xml', data: true },
    Docker: { endings: ['Dockerfile', '.dockerfile'], grammar: 'docker' },
    Make: { endings: ['Makefile', '.mk'], grammar: 'make' },
    Terraform: { endings: ['.tf'], grammar: 'terraform' },
    Protobuf: { endings: ['.proto'], grammar: 'proto' },
    GraphQL: { endings: ['.graphql', '.gql'], grammar: 'graphql' },
};

type LanguageOfFile = { name: string; grammar: BundledLanguage; data: boolean };
const BY_ENDING = new Map<string, LanguageOfFile>(
    Object.entries(LANGUAGES).flatMap(([name, { endings, grammar, data = false, grammarsByEnding }]) =>
        endings.map((end) => [end.toLowerCase(), { name, grammar: grammarsByEnding?.[end] ?? grammar, data }] as const),
    ),
);

function findLanguage(file: string): LanguageOfFile | undefined {
    const name = file.slice(file.lastIndexOf('/') + 1).toLowerCase();
    if (BY_ENDING.has(name)) return BY_ENDING.get(name);
    // The longest ending decides, so each dot is tried from the first: .blade.php before .php.
    for (let dot = name.indexOf('.', 1); dot >= 0; dot = name.indexOf('.', dot + 1))
        if (BY_ENDING.has(name.slice(dot))) return BY_ENDING.get(name.slice(dot));
}

export const languageOf = (file: string): string | null => findLanguage(file)?.name ?? null;

export const grammarOf = (file: string): BundledLanguage | undefined => findLanguage(file)?.grammar;

export const isCode = (file: string): boolean => findLanguage(file)?.data === false;
