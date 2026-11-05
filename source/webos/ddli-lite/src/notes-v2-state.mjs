// Shared lock order for migration, incremental pushes, and legacy apps writes.
// Caller already owns member/session locks within the same SQL transaction.
export async function lockNotesState(db,owner){
  await db.query('INSERT INTO itab_lite.notes_state(owner_id) VALUES($1) ON CONFLICT DO NOTHING',[owner]);
  return (await db.query('SELECT enabled,cursor,legacy_snapshot FROM itab_lite.notes_state WHERE owner_id=$1 FOR UPDATE',[owner])).rows[0];
}
