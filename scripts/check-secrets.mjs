#!/usr/bin/env node
// 비밀 키 노출 검사기
// 1) Claude Code 훅(PostToolUse)에서: stdin 으로 받은 JSON 의 tool_input.file_path 파일을 검사
// 2) 직접 실행: `npm run check:secrets` → git 에 올라갈 모든 파일 검사
// 발견하면 exit 2 + stderr 메시지 → Claude 가 메시지를 보고 스스로 고치게 된다.
import { readFileSync, existsSync } from "fs";
import { execSync } from "child_process";
import { basename } from "path";

const RULES = [
  { name: "Supabase/JWT 형태의 키", re: /eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/ },
  { name: "Supabase 비밀 키(sb_secret_)", re: /sb_secret_[A-Za-z0-9_-]{10,}/ },
  { name: "OpenAI/Anthropic 형태의 API 키", re: /\bsk-(ant-)?[A-Za-z0-9_-]{20,}/ },
  { name: "GitHub 토큰", re: /\bgh[pousr]_[A-Za-z0-9]{20,}/ },
  { name: "service_role 키를 브라우저에 노출하는 변수명", re: /NEXT_PUBLIC_[A-Z_]*SERVICE_ROLE/ },
];

const SKIP = (f) =>
  /(^|[\/])(node_modules|\.next|\.git)[\/]/.test(f) ||
  /^\.env(\.local|\.development|\.production)?$/.test(basename(f)) || // .env 는 원래 비밀 값을 두는 곳(커밋 안 됨)
  basename(f) === "check-secrets.mjs";

function scan(file) {
  if (SKIP(file) || !existsSync(file)) return [];
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    return [];
  }
  const found = [];
  text.split(/\r?\n/).forEach((line, i) => {
    for (const r of RULES) if (r.re.test(line)) found.push(`${file}:${i + 1}  ${r.name}`);
  });
  return found;
}

function report(found) {
  if (found.length === 0) return 0;
  console.error(
    "[비밀 키 검사] 저장소에 올라가면 안 되는 값이 있습니다. 값은 .env.local / Vercel 환경변수로 옮기고 코드에서는 process.env 로 읽으세요.\n" +
      found.join("\n")
  );
  return 2;
}

if (process.argv.includes("--all")) {
  const files = execSync("git ls-files --cached --others --exclude-standard", { encoding: "utf8" })
    .split("\n")
    .filter(Boolean);
  const found = files.flatMap(scan);
  const code = report(found);
  if (code === 0) console.log(`[비밀 키 검사] 통과 (${files.length}개 파일)`);
  process.exit(code);
} else {
  let input = "";
  process.stdin.on("data", (c) => (input += c));
  process.stdin.on("end", () => {
    let file;
    try {
      file = JSON.parse(input)?.tool_input?.file_path;
    } catch {
      process.exit(0);
    }
    process.exit(file ? report(scan(file)) : 0);
  });
}
