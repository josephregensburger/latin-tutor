type SemanticClass = {
  readonly id: bigint;
  readonly classKey: string;
  readonly label: string;
  readonly parentId: bigint | null;
};

// Validate a complete proposed hierarchy, including unchanged rows on reparenting.
export function validateSemanticHierarchy(classes: readonly SemanticClass[]): void {
  const parents = new Map<bigint, bigint | null>();
  const keys = new Set<string>();
  for (const { id, classKey, label, parentId } of classes) {
    if (!classKey.trim() || !label.trim()) {
      throw new Error(`Blank semantic class key or label at ${id}`);
    }
    if (parents.has(id)) throw new Error(`Duplicate semantic class ID ${id}`);
    if (keys.has(classKey)) throw new Error(`Duplicate semantic class key ${classKey}`);
    parents.set(id, parentId);
    keys.add(classKey);
  }

  const verified = new Set<bigint>();
  for (const id of parents.keys()) {
    const path = new Set<bigint>();
    let current: bigint | null = id;
    while (current !== null && !verified.has(current)) {
      if (path.has(current)) throw new Error(`Semantic class cycle at ${current}`);
      path.add(current);
      const parent = parents.get(current);
      if (parent === undefined) throw new Error(`Missing semantic parent ${current}`);
      current = parent;
    }
    for (const member of path) verified.add(member);
  }
}

// Build once per complete hierarchy. Supply memberships for one sense at a time.
export function createSemanticMatcher(classes: readonly SemanticClass[]) {
  validateSemanticHierarchy(classes);
  const parents = new Map(classes.map(({ id, parentId }) => [id, parentId]));

  return (direct: readonly bigint[], allowed: readonly bigint[]): "match" | "mismatch" | "unknown" => {
    if (!direct.length || !allowed.length) return "unknown";
    if ([...direct, ...allowed].some(id => !parents.has(id))) return "unknown";
    const permitted = new Set(allowed);
    for (const id of direct) {
      let current: bigint | null = id;
      while (current !== null) {
        if (permitted.has(current)) return "match";
        current = parents.get(current) ?? null;
      }
    }
    return "mismatch";
  };
}
