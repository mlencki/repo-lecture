// By their names alone: these files are never read into facts and never shown.

const SECRET_NAMES = [
    // .env, .env.local, prod.env, .env-production
    /\.env(\..*)?$/is,
    /^\.env(rc)?([-_~].*)?$/is,
    /^\.(npmrc|netrc|pypirc|htpasswd|pgpass|git-credentials|dockercfg|vault-token|s3cfg|boto|my\.cnf)$/i,
    /^auth\.json$/i,
    // Also id_rsa_work, but not code about one: id_rsa_parser.go
    /^id_(rsa|dsa|ecdsa|ed25519)[^.]*(\.pub)?$/i,
    // credentials, prod.kubeconfig
    /(^|[-_.])(credentials|secrets?|kubeconfig)$/i,
    /.\.(pem|key|p8|p12|pfx|keystore|jks|ppk|kdbx|tfvars|tfvars\.json|tfstate|tfstate\.backup)$/is,
];

// A secret only in the folder of its program.
const SECRET_PATH = /(^|\/)(\.docker\/config\.json|\.kube\/config)$/i;

// `secrets.ts` and `CredentialsProvider.java` are code: the names below count only with an ending of data,
// or with none.
const DATA_ENDING = '\\.(json|ya?ml|toml|ini|txt|xml|csv|properties|env)';
const DATA_NAME = new RegExp(`${DATA_ENDING}$`, 'i');
const NAME_WITHOUT_ENDING = /^\.?[^.]+$/;

// gcp-credentials.json, secrets-production.yml, client_secret_123.json, kubeconfig-prod.
const NAME_ABOUT_SECRETS = /(^|[-_.])(credentials|secrets?|kubeconfig)[-_.]/i;

// The keys a cloud hands out as JSON. A service account in YAML is a manifest and no key.
const CLOUD_KEY_NAME = /(service[-_]?account([-_]?key)?[-_.]|firebase-adminsdk)/i;
const FOLDER_FOR_SECRETS = /(^|\/)\.?secrets\//i;

// .env.example and secrets-sample.yml are written to be read; .env.example.local is a real one.
const TEMPLATE_NAME = new RegExp(`[-_.](example|sample|template|dist)(${DATA_ENDING})?$`, 'i');

/** Workflows name the secrets they use and hold none: GitHub keeps those elsewhere. */
const WORKFLOW = /(^|\/)\.github\/workflows\/[^/]+\.ya?ml$/;

export function isSecret(file: string): boolean {
    const name = file.slice(file.lastIndexOf('/') + 1);
    if (TEMPLATE_NAME.test(name) || WORKFLOW.test(file)) return false;
    if (SECRET_PATH.test(file) || SECRET_NAMES.some((secret) => secret.test(name))) return true;
    if (!DATA_NAME.test(name) && !NAME_WITHOUT_ENDING.test(name)) return false;
    return (
        NAME_ABOUT_SECRETS.test(name) ||
        FOLDER_FOR_SECRETS.test(file) ||
        (/\.json$/i.test(name) && CLOUD_KEY_NAME.test(name))
    );
}
