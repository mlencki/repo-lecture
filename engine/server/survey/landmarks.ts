import { matchesGlob } from 'node:path/posix';
import { shortenPaths } from './folders.ts';

/** By their names in small letters. Nothing is said of what is in them. */
const LANDMARKS: Record<string, string> = {
    documents:
        '**/{readme*,changelog,changelog*.{md,mdx,rst,adoc,org,txt},{contributing,architecture,design,roadmap,todo}{,.md,.mdx,.rst,.adoc,.org,.txt},agents.md,claude.md,{docs,doc,adr}/**/*.{md,mdx,rst,adoc,org,txt},*.ipynb}',
    manifests:
        '**/{package.json,deno.json,composer.json,cargo.toml,pyproject.toml,setup.py,requirements*.txt,go.mod,gemfile,*.gemspec,pom.xml,build.gradle*,*.csproj,*.sln,package.swift,mix.exs,pubspec.yaml,*.rockspec,cmakelists.txt,meson.build}',
    commands: '**/{makefile,gnumakefile,justfile,taskfile.y*ml,rakefile,procfile}',
    interfaces: '**/{*.{proto,graphql,gql},{openapi,swagger,asyncapi}*.{json,yml,yaml}}',
    ci: '**/{.github/workflows/*.y*ml,.gitlab-ci.yml,.circleci/config.yml,azure-pipelines.yml,.travis.yml,jenkinsfile}',
    containers: '**/{dockerfile*,*.dockerfile,containerfile*,{docker-,}compose*.y*ml,chart.yaml}',
    database: '**/{*.{sql,prisma},{migrations,migrate}/**}',
};
const TESTS = '**/{{test,tests,spec,specs,__tests__}/**,*{.,_,-}{test,spec}.*,test_*.*}';
/** Only the capital tells OrderTest.java from Latest.java. */
const TEST_CLASSES = '**/*{Test,Tests,Spec}.{java,kt,scala,groovy,cs,php,swift}';

const GENERATED = '**/{*.pb.*,*_pb2*.py,*_pb.{js,ts},*.g.dart,*.g.cs,*.designer.cs,*.generated.*,*.min.{js,css}}';
const GENERATED_COMMENT = /^\s*(\/\/|\/?\*|#|--|;).*(code generated .*do not edit|@generated\b)/im;
const TOP_OF_FILE_CHARACTERS = 2000;

const MOST_PATHS = 20;

const isNamedLike = (file: string, glob: string) => matchesGlob(file.toLowerCase(), glob);

/** A target may keep its dependencies in git. */
export const isVendored = (file: string): boolean => /(^|\/)(vendor|node_modules)\//.test(file);

export const isTest = (file: string): boolean => isNamedLike(file, TESTS) || matchesGlob(file, TEST_CLASSES);

export const isGenerated = (file: string, read: (file: string) => string | null): boolean =>
    isNamedLike(file, GENERATED) || GENERATED_COMMENT.test((read(file) ?? '').slice(0, TOP_OF_FILE_CHARACTERS));

export function describeLandmarks(files: string[]): string {
    const kinds = Object.entries(LANDMARKS).map(([kind, glob]) => ({
        kind,
        found: files.filter((file) => isNamedLike(file, glob)),
    }));
    return [...kinds, { kind: 'tests', found: files.filter(isTest) }]
        .filter(({ found }) => found.length)
        .map(({ kind, found }) => [kind, ...shortenPaths(found, MOST_PATHS).map((path) => `  ${path}`), ''].join('\n'))
        .join('\n');
}
