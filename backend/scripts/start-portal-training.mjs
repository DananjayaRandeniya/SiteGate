import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('../../', import.meta.url));
const backendRoot = fileURLToPath(new URL('../', import.meta.url));
const projectLabel = 'com.docker.compose.project';
const directoryLabel = 'com.docker.compose.project.working_dir';
const workerSettings = join(backendRoot, '.env.training-worker');
const webSettings = join(backendRoot, '.env.training-web');

function dockerOutput(args) {
  const result = spawnSync('docker', args, {
    cwd: projectRoot,
    encoding: 'utf8',
    windowsHide: true,
  });
  if (result.error || result.status !== 0) {
    throw new Error(
      'Could not read the Docker stack. Open Docker Desktop and try again.',
    );
  }
  return result.stdout.trim();
}

function inspect(ids) {
  return ids.length
    ? JSON.parse(dockerOutput(['inspect', '--type', 'container', ...ids]))
    : [];
}

function listContainers(filters, runningOnly = false) {
  const args = ['ps', '-q'];
  if (!runningOnly) args.push('-a');
  for (const filter of filters) args.push('--filter', filter);
  return dockerOutput(args).split(/\s+/).filter(Boolean);
}

function findProject() {
  const shared = inspect(listContainers(['name=^/(kafka|kafka-init|mongo)$']));
  const projects = new Set();
  for (const { Name, Config } of shared) {
    const project = Config.Labels?.[projectLabel];
    const directory = Config.Labels?.[directoryLabel];
    if (
      !project ||
      !directory ||
      (relative(projectRoot, directory) !== '' &&
        relative(backendRoot, directory) !== '')
    ) {
      throw new Error(
        `Docker container ${Name} belongs to another setup. Check which Docker project owns it before starting SiteGate.`,
      );
    }
    projects.add(project);
  }
  if (projects.size > 1) {
    throw new Error(
      `Kafka and MongoDB are split across Docker projects (${[...projects].join(', ')}). Use a single SiteGate stack so its data stays together.`,
    );
  }
  return projects.values().next().value ?? 'sitegate';
}

function findService(project, service, runningOnly = false) {
  const containers = inspect(
    listContainers(
      [
        `label=${projectLabel}=${project}`,
        `label=com.docker.compose.service=${service}`,
      ],
      runningOnly,
    ),
  );
  return (
    containers.find((container) => container.State.Running) ?? containers[0]
  );
}

function readKey(container, name) {
  return findKey(container?.Config.Env, name);
}

function findKey(entries, name) {
  const prefix = `${name}=`;
  const value = entries
    ?.find((entry) => entry.startsWith(prefix))
    ?.slice(prefix.length)
    .trim();
  return value && Buffer.byteLength(value) >= 32 && !/\s/.test(value)
    ? value
    : undefined;
}

function savedKey(path, name) {
  try {
    return findKey(readFileSync(path, 'utf8').split(/\r?\n/), name);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

const key = () => randomBytes(32).toString('base64url');

async function run() {
  const option = process.argv[2];
  if (process.argv.length > 3 || (option && option !== '--postman-token')) {
    throw new Error(
      'Usage: node backend/scripts/start-portal-training.mjs [--postman-token]',
    );
  }

  const project = findProject();
  const worker = findService(
    project,
    'worker-service',
    option === '--postman-token',
  );
  const workerToken = readKey(worker, 'WORKER_ADMIN_TOKEN');

  if (option === '--postman-token') {
    if (!workerToken) {
      throw new Error(
        'Start the SiteGate training stack before copying its Worker token.',
      );
    }
    process.stdout.write(workerToken);
    return;
  }

  const web = findService(project, 'web');
  const hostPort =
    process.env.WEB_HOST_PORT ||
    web?.NetworkSettings.Ports?.['3000/tcp']?.[0]?.HostPort ||
    '3000';
  const adminToken =
    savedKey(workerSettings, 'WORKER_ADMIN_TOKEN') ??
    workerToken ??
    readKey(web, 'WORKER_ADMIN_TOKEN') ??
    key();
  const sessionSecret =
    savedKey(webSettings, 'SITEGATE_MOCK_SESSION_SECRET') ??
    readKey(web, 'SITEGATE_MOCK_SESSION_SECRET') ??
    key();
  writeFileSync(workerSettings, `WORKER_ADMIN_TOKEN=${adminToken}\n`, {
    mode: 0o600,
  });
  writeFileSync(
    webSettings,
    `WORKER_ADMIN_TOKEN=${adminToken}\nSITEGATE_MOCK_SESSION_SECRET=${sessionSecret}\n`,
    { mode: 0o600 },
  );

  const result = spawnSync(
    'docker',
    [
      'compose',
      '-p',
      project,
      '-f',
      'backend/docker-compose.yml',
      'up',
      '-d',
      '--build',
      '--wait',
      'web',
      'access-service',
      'audit-alert-service',
    ],
    {
      cwd: projectRoot,
      stdio: 'inherit',
      env: {
        ...process.env,
        WEB_HOST_PORT: hostPort,
      },
    },
  );

  if (result.status !== 0) {
    throw new Error(
      'SiteGate did not start. Check the Docker error above. If the web port is busy, set WEB_HOST_PORT to 3100 and retry.',
    );
  }
  const login = await fetch(`http://127.0.0.1:${hostPort}/login`, {
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
  });
  if (!login.ok || !(await login.text()).includes('id="role"')) {
    throw new Error(
      `The portal on port ${hostPort} did not show the role picker. Check that you’re opening the SiteGate container for Docker project ${project}.`,
    );
  }
  console.log(
    `Sign in at http://localhost:${hostPort}/login (Docker project: ${project}).`,
  );
  console.log(
    'For Postman, run the same script with --postman-token to get this machine’s Worker token.',
  );
}

try {
  await run();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
