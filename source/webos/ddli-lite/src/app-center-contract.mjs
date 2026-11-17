// Use the saved instance, preferring the current group, including its folders.
export function findAppCenterWidget(navConfig, component, activeGroupId) {
  if (!Array.isArray(navConfig) || !component || component === 'appcenterapp') return null;
  function visit(entries) {
    if (!Array.isArray(entries)) return null;
    for (const entry of entries) {
      if (!entry || typeof entry !== 'object') continue;
      if (entry.component === component) return entry;
      const nested = visit(entry.children);
      if (nested) return nested;
    }
    return null;
  }
  const current = navConfig.find(group => group?.id == activeGroupId);
  return visit(current?.children) || visit(navConfig);
}

// Use the saved instance, preferring the current group, including its folders.
export function findAppCenterWidget(navConfig, component, activeGroupId) {
  if (!Array.isArray(navConfig) || !component || component === 'appcenterapp') return null;
  function visit(entries) {
    if (!Array.isArray(entries)) return null;
    for (const entry of entries) {
      if (!entry || typeof entry !== 'object') continue;
      if (entry.component === component) return entry;
      const nested = visit(entry.children);
      if (nested) return nested;
    }
    return null;
  }
  const current = navConfig.find(group => group?.id == activeGroupId);
  return visit(current?.children) || visit(navConfig);
}
