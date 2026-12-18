import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// 디자인 기준 (globals.css @theme 참고): 정해 둔 글자 크기·굵기·모서리·색만 쓴다.
// 클래스 문자열(따옴표·템플릿 리터럴)에서 기준 밖 값을 찾아 에러로 막는다.
const DESIGN_RULES = [
  [/(^|[\s:"'`])text-(xs|sm|base|lg|[2-9]?xl)(?=[\s"'`]|$)/, "글자 크기는 text-display·title-1~3·body·body-sm·caption·badge만 써요."],
  [/text-\[(1\d|[2-9]\d)(\.\d+)?px\]/, "글자 크기를 px로 직접 쓰지 말고 기준 토큰(text-body 등)을 써요. (구장 위 10px 미만만 예외)"],
  [/(^|[\s:"'`])font-(semibold|black|light|thin)(?=[\s"'`]|$)/, "글자 굵기는 font-normal·medium·bold·extrabold만 써요."],
  [/(^|[\s:"'`])rounded-(sm|md)(?=[\s"'`]|$)/, "모서리는 rounded-lg(8)·xl(12)·2xl(16)·3xl(20)·full만 써요."],
  [/rounded-\[(?!10px\])\d+px\]/, "모서리를 px로 직접 쓰지 말고 rounded-lg·xl·2xl·3xl을 써요. (세그먼트 안쪽 10px만 예외)"],
  [/(bg|text|border|from|to|via|fill|stroke)-\[#[0-9a-fA-F]{3,8}\]/, "클래스에 색 코드를 직접 쓰지 말고 색 토큰(text-win, bg-tint 등)을 써요."],
  [/(^|[\s:"'`])(text|bg|border|placeholder|from|to|via|ring|fill|stroke)-(red|blue|pink|navy)(-soft|-muted)?(?=[\s"'`/]|$)/, "옛 색 이름(red·blue·pink·navy)은 쓰지 않아요. 역할 이름(accent·danger·panel·onpanelmuted 등)을 써요."],
  [/(^|[\s:"'`-])(p[xytblrse]?|m[xytblrse]?|space-[xy])-([1-9]\d*)\.5(?=[\s"'`]|$)/, "여백은 4px 단위(1·2·3·4·5·6·8)로 써요. 0.5(2px)만 미세 조정용으로 허용해요."],
  [/(^|[\s:"'`])gap(-[xy])?-([2-9]|\d{2,})\.5(?=[\s"'`]|$)/, "간격은 4px 단위로 써요. gap-1.5는 아이콘과 글자 사이에만 써요."],
  [/(^|[\s:"'`-])(p[xytblrse]?|m[xytblrse]?|gap(-[xy])?)-\[\d+px\]/, "여백을 px로 직접 쓰지 말고 4px 단위 값(p-4 등)을 써요."],
];
const designSelectors = DESIGN_RULES.flatMap(([re, message]) => [
  { selector: `Literal[value=${re}]`, message },
  { selector: `TemplateElement[value.raw=${re}]`, message },
]);

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: { "no-restricted-syntax": ["error", ...designSelectors] },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
