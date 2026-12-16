# Project Agent Rules

## Clean Code Standards

- **Naming & Clarity**: Use descriptive names that reveal intent. Avoid abbreviations and generic names like `data`, `item`, or `temp`.
- **Small Functions & Early Returns**: Keep functions focused on one responsibility. Use guard clauses to avoid deep nesting.
- **Strict Types & Error Handling**: Avoid `any`; narrow `unknown` types explicitly. Never swallow errors—add context or rethrow.
- **No Dead Code or Magic Numbers**: Remove unused imports, variables, and commented-out code. Extract magic numbers into named constants.

```typescript
// ❌ BAD
function proc(d: any) {
  if (d) {
    if (d.status === 200) {
      return d.val;
    }
  }
  return null;
}

// ✅ GOOD
const HTTP_OK = 200;

function extractValue(response: { status: number; value: string } | null): string | null {
  if (!response || response.status !== HTTP_OK) {
    return null;
  }
  return response.value;
}
```

## OOP: Composition Over Inheritance

- **Default to composition**: Inject dependencies and delegate behaviour to collaborator objects instead of extending base classes just to share code.
- **Keep hierarchies shallow**: Avoid multi-level inheritance chains that couple subclasses to parent internals.
- **When inheritance is clearly better**: Use inheritance only for a true "is-a" relationship where subclasses customize or specialize behaviour (e.g., template methods, polymorphic variants) rather than merely reusing utilities.

```typescript
// ❌ BAD: Inheriting just to reuse utility behaviour
class BaseCompiler {
  protected hash(input: string): string { /* ... */ return input; }
}
class StyleCompiler extends BaseCompiler { /* ... */ }

// ✅ GOOD: Composing collaborators
interface Hasher {
  hash(input: string): string;
}

class StyleCompiler {
  constructor(private readonly hasher: Hasher) {}
  compile(input: string) {
    return this.hasher.hash(input);
  }
}

// ✅ GOOD: Inheritance for clear polymorphic behaviour specialization
abstract class RuleFormatter {
  format(rule: string): string {
    return `${this.prefix()}${rule}`;
  }
  protected abstract prefix(): string;
}
```

## DDD: Domain-First Bounded Contexts

- **Domain first**: Model core business concepts as value objects, entities, and domain services using ubiquitous language before designing adapters or I/O.
- **Keep domain pure**: Domain modules must not depend on bundler, AST, framework, or transport details; invert dependencies through ports/adapters.
- **Respect bounded contexts**: Keep each context's models self-contained and communicate across context boundaries via explicit contracts or anti-corruption layers.

```typescript
// ❌ BAD: Domain rule coupled to Babel AST / bundler internals
export class StyleRule {
  static fromAst(path: NodePath<t.ObjectProperty>) { /* ... */ }
}

// ✅ GOOD: Pure domain value object + adapter in outer context
export class StyleRule {
  static create(input: StyleRuleInput): StyleRule { /* ... */ }
}

// In babel-plugin adapter context:
const styleInput = evaluator.evaluateObject(arg); // translates AST -> domain input
const { rules } = compiler.compile(styleInput);
```

## Testing Standards (`**/*.test.{ts,tsx}`)

- **Arrange-Act-Assert**: Keep each section small (2–3 lines), separated by blank lines, with no narration comments. Place helpers at the bottom of the topmost `describe` block.
- **Important values stay in the test**: Keep key inputs and expected values as visible primitives at the call site—avoid opaque `expected` blobs or `help()`/`setup()` names.
- **One behavioural concept per test & DAMP over DRY**: Name tests like specifications. Allow repeated setup across tests when it keeps each test self-contained.
- **Test state, not interactions**: Assert on returned values, thrown errors, or 1st-level persist/collaborator inputs—not internal method call sequences.
- **Prefer real implementations over mocks**: Order of preference: Real > Fake > Canned Stub > Mock. Double only 1st-level collaborators; keep doubles dumb and fresh per test.
- **Prune redundancy**: Every test must guard a distinct mutant. Merge input-only variants with `it.each`, drop subset/guard assertions (`toBeDefined()` before `.x`), and use `toThrow`/`rejects.toThrow` instead of `try`/`catch`.
