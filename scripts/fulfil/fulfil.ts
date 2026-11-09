/**
 * One command for a Fiverr order. See scripts/fulfil/README.md.
 *
 *   npx tsx scripts/fulfil/fulfil.ts init    <slug> --gig love-astro|relocation --price 30
 *   npx tsx scripts/fulfil/fulfil.ts analyze <slug>          free: chart, city lines/houses, suggestions
 *   npx tsx scripts/fulfil/fulfil.ts audit   <slug>          free: engine-free check of every distance
 *   npx tsx scripts/fulfil/fulfil.ts run     <slug> --yes    PAID (~$1-2, ~6 min): narration; never emails
 *   npx tsx scripts/fulfil/fulfil.ts render  <slug>          free: edits.ts + content.ts -> PDF
 *   npx tsx scripts/fulfil/fulfil.ts qa      <slug>          free: pre-delivery gate
 *
 * <slug> is a folder name under scripts/relocation-report/output/ (or a path to an order folder).
 */
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'fs';
import path from 'path';
import { loadOrder, orderDir, presetFor, reportCities, REPO_ROOT, type FulfilOrder } from './order';
import { analyze, printAnalysis, type Analysis } from './analyze';
import { audit } from './audit';
import { render } from './render';
import { qa } from './qa';

function loadEnvFromAncestors(): void {
  // AI Gateway auth lives in .env.local (VERCEL_OIDC_TOKEN works locally). Worktrees sit
  // under the main checkout, so walk up until one is found. Values are never printed.
  if (process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN) return;
  let d = REPO_ROOT;
  for (let i = 0; i < 6; i++) {
    const f = path.join(d, '.env.local');
    if (existsSync(f)) return process.loadEnvFile(f);
    d = path.dirname(d);
  }
  throw new Error('no .env.local found for AI Gateway auth');
}

async function cmdInit(slug: string, args: string[]): Promise<void> {
  const flag = (n: string) => args[args.indexOf(n) + 1];
  const gig = (flag('--gig') ?? 'love-astro') as FulfilOrder['gig'];
  const price = Number(flag('--price') ?? 30);
  const dir = orderDir(slug);
  if (existsSync(path.join(dir, 'order.json'))) throw new Error(`${dir} already has an order.json`);
  mkdirSync(dir, { recursive: true });
  const order: FulfilOrder = {
    slug: path.basename(dir),
    client: 'TODO Fiverr display name',
    gig, price,
    birth: { date: 'YYYY-MM-DD', time: 'HH:MM', lat: 0, lon: 0, placeLabel: 'City, Region, Country' },
    themes: presetFor({ gig, price, themes: [] }).defaultThemes,
    motivations: ['exploring'],
    cities: [],
    candidates: [],
    intake: 'Paste the Fiverr intake here so the letter can answer every point.',
  };
  writeFileSync(path.join(dir, 'order.json'), JSON.stringify(order, null, 2) + '\n');
  copyFileSync(path.join(__dirname, 'scaffolds', `${gig}.content.tmpl`), path.join(dir, 'content.ts'));
  copyFileSync(path.join(__dirname, 'scaffolds', 'edits.tmpl'), path.join(dir, 'edits.ts'));
  console.log(`Created ${dir}\nNext: fill order.json (birth, currentCity, candidates), then run analyze.`);
}

async function cmdRun(order: FulfilOrder, dir: string, args: string[]): Promise<void> {
  if (!args.includes('--yes')) {
    console.log('`run` makes paid AI Gateway calls (~6 min). Re-run with --yes once analyze/audit look right and order.json cities are final.');
    process.exit(2);
  }
  loadEnvFromAncestors();
  // Imported lazily so the free commands never load the AI SDK.
  const { buildFactsForOrder } = await import('../../src/lib/reportGeneration/buildFacts');
  const { narrateOrder } = await import('../../src/lib/reportGeneration/narrate');
  const { assembleReportContent } = await import('../../src/lib/reportGeneration/assemble');
  const input = {
    client: order.client,
    reportTier: 'combined' as const,
    birth: order.birth,
    themes: order.themes,
    destinationCities: reportCities(order),
    motivations: order.motivations,
  };
  const t0 = Date.now();
  const facts = await buildFactsForOrder(input);
  console.log('cities:', facts.cities.map((c) => `${c.name}(${c.lineActivations.length})`).join(', '));
  console.log('narrating (paid)...');
  const prose = await narrateOrder(input, facts);
  writeFileSync(path.join(dir, 'prose.json'), JSON.stringify(prose, null, 2));
  const content = assembleReportContent({ input, facts, prose, generatedAt: new Date() });
  writeFileSync(path.join(dir, 'base.content.json'), JSON.stringify(content, null, 2));
  console.log(`done in ${Math.round((Date.now() - t0) / 1000)}s -> base.content.json`);
  if (prose.styleWarnings?.length) console.log(`\nStyle warnings the narrator couldn't fix (handle in edits.ts):\n- ${prose.styleWarnings.join('\n- ')}`);
}

async function main(): Promise<void> {
  const [cmd, slug, ...rest] = process.argv.slice(2);
  if (!cmd || !slug) {
    console.log('usage: fulfil <init|analyze|audit|run|render|qa> <slug> [options]');
    process.exit(1);
  }
  if (cmd === 'init') return cmdInit(slug, rest);

  const dir = orderDir(slug);
  const order = loadOrder(dir);
  const analysisFile = path.join(dir, 'analysis.json');
  const needAnalysis = async (): Promise<Analysis> => analyze(order, dir);

  switch (cmd) {
    case 'analyze':
      printAnalysis(await needAnalysis(), order);
      break;
    case 'audit': {
      const r = audit(order, await needAnalysis(), reportCities(order));
      console.log(r.lines.join('\n'));
      console.log(r.failures.length ? `\nFAIL\n- ${r.failures.join('\n- ')}` : '\nAll engine figures confirmed independently.');
      if (r.failures.length) process.exit(1);
      break;
    }
    case 'run':
      await needAnalysis();
      await cmdRun(order, dir, rest);
      break;
    case 'render': {
      if (!existsSync(analysisFile)) await needAnalysis();
      const r = await render(order, dir);
      console.log(`${r.pages} pages -> ${r.pdf}`);
      console.log(r.toc.map((e) => `${e.indent ? '   ' : ''}${e.title} ${e.page ?? '?'}`).join('\n'));
      if (r.missingToc.length) console.warn('ToC entries not found in PDF:', r.missingToc);
      break;
    }
    case 'qa': {
      await needAnalysis();
      const r = await qa(order, dir);
      r.ok.forEach((x) => console.log(`ok     ${x}`));
      r.check.forEach((x) => console.log(`CHECK  ${x}`));
      r.fail.forEach((x) => console.log(`FAIL   ${x}`));
      console.log(r.fail.length ? `\n${r.fail.length} problem(s): not ready to deliver.` : '\nReady to deliver once the CHECK items look right.');
      if (r.fail.length) process.exit(1);
      break;
    }
    default:
      throw new Error(`unknown command ${cmd}`);
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
