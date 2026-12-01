import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import type { CatalogManifest, UnitDataset } from '../src/types/question';

const DATA_DIR = path.resolve(process.cwd(), 'public/data');

function validateLatexSegments(text: string, context: string, errors: string[]) {
  // Match $$...$$ first, then $...$
  const blockRegex = /\$\$([\s\S]*?)\$\$/g;
  let cleaned = text.replace(blockRegex, (_, math: string) => {
    try {
      katex.renderToString(math.trim(), { displayMode: true, throwOnError: true });
    } catch (err) {
      errors.push(`${context} [display math]: ${(err as Error).message} in $$${math}$$`);
    }
    return '';
  });

  const inlineRegex = /\$([^$\n]+?)\$/g;
  let match: RegExpExecArray | null;
  while ((match = inlineRegex.exec(cleaned)) !== null) {
    try {
      katex.renderToString(match[1].trim(), { displayMode: false, throwOnError: true });
    } catch (err) {
      errors.push(`${context} [inline math]: ${(err as Error).message} in $${match[1]}$`);
    }
  }

  // Check unmatched single $
  const remainingDollars = cleaned.replace(inlineRegex, '').match(/\$/g);
  if (remainingDollars && remainingDollars.length > 0) {
    errors.push(`${context}: Unmatched '$' delimiter detected in text: "${text.slice(0, 80)}..."`);
  }
}

function main() {
  const errors: string[] = [];
  const catalogPath = path.join(DATA_DIR, 'catalog.json');
  if (!fs.existsSync(catalogPath)) {
    console.error('Missing catalog.json at', catalogPath);
    process.exit(1);
  }

  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf-8')) as CatalogManifest;
  const seenQuestionIds = new Set<string>();
  let totalQuestions = 0;
  let availableUnits = 0;

  for (const unit of catalog.units) {
    if (!unit.available || !unit.file) continue;
    availableUnits++;
    const filePath = path.join(DATA_DIR, unit.file);
    if (!fs.existsSync(filePath)) {
      errors.push(`Unit ${unit.unitId}: file not found -> ${unit.file}`);
      continue;
    }

    const dataset = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as UnitDataset;
    if (dataset.unitId !== unit.unitId) {
      errors.push(`Unit ID mismatch: catalog=${unit.unitId} vs file=${dataset.unitId}`);
    }

    for (const q of dataset.questions) {
      totalQuestions++;
      const ctx = `[${unit.unitId} / ${q.id}]`;
      if (seenQuestionIds.has(q.id)) {
        errors.push(`${ctx}: Duplicate question ID "${q.id}"`);
      }
      seenQuestionIds.add(q.id);

      if (q.choices.length !== 4) {
        errors.push(`${ctx}: Must have exactly 4 choices, got ${q.choices.length}`);
      }
      const correctCount = q.choices.filter((c) => c.isCorrect).length;
      if (correctCount !== 1) {
        errors.push(`${ctx}: Must have exactly 1 correct choice, got ${correctCount}`);
      }

      validateLatexSegments(q.problemStatement, `${ctx} problemStatement`, errors);
      validateLatexSegments(q.focusPrompt, `${ctx} focusPrompt`, errors);
      validateLatexSegments(q.approachCore.chartSummary, `${ctx} chartSummary`, errors);
      validateLatexSegments(q.approachCore.pointerDetail, `${ctx} pointerDetail`, errors);
      q.approachCore.triggerSignals.forEach((s, idx) =>
        validateLatexSegments(s, `${ctx} triggerSignal[${idx}]`, errors)
      );

      for (const c of q.choices) {
        validateLatexSegments(c.text, `${ctx} choice.${c.id}.text`, errors);
        validateLatexSegments(c.feedback, `${ctx} choice.${c.id}.feedback`, errors);
        if (!c.isCorrect && !c.trapType) {
          errors.push(`${ctx} choice.${c.id}: Incorrect choice missing trapType`);
        }
      }

      validateLatexSegments(q.practiceSolution.finalAnswer, `${ctx} finalAnswer`, errors);
      q.practiceSolution.solutionSteps.forEach((st, idx) =>
        validateLatexSegments(st, `${ctx} solutionStep[${idx}]`, errors)
      );
      q.practiceSolution.scoringCheckpoints.forEach((cp, idx) =>
        validateLatexSegments(cp, `${ctx} checkpoint[${idx}]`, errors)
      );
      if (q.practiceSolution.reviewNotes) {
        validateLatexSegments(q.practiceSolution.reviewNotes, `${ctx} reviewNotes`, errors);
      }

      for (const alt of q.alternativeApproaches) {
        validateLatexSegments(alt.firstStep, `${ctx} alt.${alt.id}.firstStep`, errors);
        validateLatexSegments(alt.explanation, `${ctx} alt.${alt.id}.explanation`, errors);
        alt.fullSteps?.forEach((st, idx) =>
          validateLatexSegments(st, `${ctx} alt.${alt.id}.step[${idx}]`, errors)
        );
      }
    }
  }

  if (errors.length > 0) {
    console.error(`\n❌ Validation failed with ${errors.length} error(s):`);
    for (const e of errors) console.error('  -', e);
    process.exit(1);
  }

  console.log(
    `✅ Validation passed! ${availableUnits}/${catalog.units.length} active units, ${totalQuestions} questions verified (0 schema or KaTeX errors).`
  );
}

main();
