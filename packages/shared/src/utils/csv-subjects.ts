import { SUBJECT_COLOR_PALETTE } from '../constants/design-tokens.js';

export interface ParsedCsvTopicNode {
  title: string;
  subTopics: string[];
}

export interface ParsedCsvSubjectGroup {
  name: string;
  color: string;
  weight: number;
  priority: number;
  topics: ParsedCsvTopicNode[];
}

export interface ParsedSubjectsCsvResult {
  groups: ParsedCsvSubjectGroup[];
  warnings: string[];
}

function splitCsvLine(line: string, delimiter: ',' | ';'): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function detectDelimiter(headerLine: string): ',' | ';' {
  const semicolons = (headerLine.match(/;/g) ?? []).length;
  const commas = (headerLine.match(/,/g) ?? []).length;
  return semicolons > commas ? ';' : ',';
}

function normalizeColor(raw: string | undefined, fallbackIndex: number): string {
  if (raw && /^#[0-9A-Fa-f]{6}$/.test(raw.trim())) {
    return raw.trim().toUpperCase();
  }
  return SUBJECT_COLOR_PALETTE[fallbackIndex % SUBJECT_COLOR_PALETTE.length]!;
}

/**
 * Faz o parse de um CSV hierárquico de disciplinas e assuntos.
 * Formato esperado (com ou sem cabeçalho):
 * disciplina,assunto,subassunto,cor,peso,prioridade
 */
export function parseSubjectsCsv(csvText: string): ParsedSubjectsCsvResult {
  const rawLines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  if (rawLines.length === 0) {
    return { groups: [], warnings: ['Nenhuma linha válida encontrada no CSV.'] };
  }

  const delimiter = detectDelimiter(rawLines[0]!);
  const firstCols = splitCsvLine(rawLines[0]!, delimiter).map((c) => c.toLowerCase());
  const hasHeader =
    firstCols[0]?.includes('disciplina') ||
    firstCols[0]?.includes('subject') ||
    firstCols[0]?.includes('materia');

  const dataLines = hasHeader ? rawLines.slice(1) : rawLines;
  const groupMap = new Map<string, ParsedCsvSubjectGroup>();
  const warnings: string[] = [];

  dataLines.forEach((line, idx) => {
    const cols = splitCsvLine(line, delimiter);
    const subjectName = (cols[0] ?? '').trim();
    const topicTitle = (cols[1] ?? '').trim();
    const subTopicTitle = (cols[2] ?? '').trim();
    const rawColor = cols[3];
    const rawWeight = cols[4];
    const rawPriority = cols[5];

    if (subjectName.length < 2) {
      warnings.push(`Linha ${idx + (hasHeader ? 2 : 1)}: nome de disciplina ignorado.`);
      return;
    }

    const key = subjectName.toLowerCase();
    let group = groupMap.get(key);
    if (!group) {
      const parsedWeight = Number(rawWeight?.replace(',', '.'));
      const parsedPriority = Number(rawPriority);
      group = {
        name: subjectName.slice(0, 80),
        color: normalizeColor(rawColor, groupMap.size),
        weight:
          Number.isFinite(parsedWeight) && parsedWeight >= 0.5 && parsedWeight <= 5
            ? parsedWeight
            : 1,
        priority:
          Number.isInteger(parsedPriority) && parsedPriority >= 1 && parsedPriority <= 5
            ? parsedPriority
            : 3,
        topics: [],
      };
      groupMap.set(key, group);
    }

    if (topicTitle.length >= 2) {
      let topicNode = group.topics.find(
        (t) => t.title.toLowerCase() === topicTitle.toLowerCase(),
      );
      if (!topicNode) {
        topicNode = { title: topicTitle.slice(0, 140), subTopics: [] };
        group.topics.push(topicNode);
      }

      if (
        subTopicTitle.length >= 2 &&
        !topicNode.subTopics.some((s) => s.toLowerCase() === subTopicTitle.toLowerCase())
      ) {
        topicNode.subTopics.push(subTopicTitle.slice(0, 140));
      }
    }
  });

  return {
    groups: Array.from(groupMap.values()),
    warnings,
  };
}
