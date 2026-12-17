import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Button, Chip, Cover, EmptyArt, IconButton, Notice, PageHeader, ProgressBar, ScreenEnter, SectionHeading, ThemeToggle } from "../components/ui.jsx";
import { fonts } from "../theme.js";
import { useThemed } from "../providers/ThemeProvider.jsx";
import { useConnection } from "../providers/ConnectionProvider.jsx";
import { incrementChapter, useEntries, useLists, useTrackerMutations } from "../hooks/useTracker.js";
import { getErrorMessage } from "../api/http.js";
import { fetchFreshTotal } from "../hooks/useCatalog.js";
import { READING_STATUSES, STATUS_LABELS, settleProgress } from "../types.js";
import { SORTS, sortEntries } from "../library.js";

export default function LibraryScreen() {
  const { colors, styles } = useThemed(makeStyles);
  const connection = useConnection();
  const entries = useEntries();
  const lists = useLists();
  const actions = useTrackerMutations();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('all');
  const [listId, setListId] = useState('all');
  const [sort, setSort] = useState('recent');
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(null);
  const [progress, setProgress] = useState('');
  const [editStatus, setEditStatus] = useState('reading');
  const [editList, setEditList] = useState(null);
  const [manageLists, setManageLists] = useState(false);
  const [listName, setListName] = useState('');
  const [renameId, setRenameId] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);
  const busy = saving || actions.addEntry.isPending || actions.updateEntry.isPending || actions.removeEntry.isPending ||
  actions.addList.isPending || actions.renameList.isPending || actions.removeList.isPending;
  const allEntries = entries.data ?? [];
  // Until entries load (or when the first load fails), counts are unknown, not zero.
  const entriesLoaded = entries.data !== undefined;
  const allLists = lists.data ?? [];
  const selectedList = allLists.find((list) => list.id === listId);
  const visible = sortEntries(allEntries.filter((entry) => (status === 'all' || entry.status === status) && (
  listId === 'all' || (listId === 'unfiled' ? !entry.listId : entry.listId === listId)) &&
  entry.title.toLocaleLowerCase().includes(query.toLocaleLowerCase().trim())), sort);
  function openEditor(entry) {
    if (busy) return;
    setEditing(entry);setProgress(String(entry.progress));setEditStatus(entry.status);setEditList(entry.listId);setModalError('');
  }
  const listBlocked = (lists.isError || lists.isPending) && editList !== editing?.listId;
  async function saveEntry() {
    if (!editing || busy) return;
    // Count the catalog check as busy too, so Save and Close stay locked until the save ends.
    setSaving(true);
    try {await submitEntry();} finally {setSaving(false);}
  }
  async function submitEntry() {
    setModalError('');
    if (!/^\d+$/.test(progress.trim())) {setModalError('Enter a whole chapter number, starting from 0.');return;}
    // Keep status and progress in step, as the Title screen does.
    let total = editing.totalChapters;
    let freshTotal;
    if (total !== null && Number(progress) > total) {
      // The series may have grown since it was saved: check the catalog before refusing.
      try {
        freshTotal = await fetchFreshTotal(queryClient, editing.mangaId);
      } catch {
        setModalError('This title has ' + total + ' saved chapters, and the catalog could not be checked for more. Try again in a moment.');return;
      }
      if (freshTotal !== null && Number(progress) > freshTotal) {setModalError('This title has ' + freshTotal + ' chapters. Choose a chapter within that range.');return;}
      total = freshTotal;
    }
    const settled = settleProgress({ progress: Number(progress), status: editStatus, total });
    const changes = { ...settled, listId: editList };
    if (freshTotal !== undefined) changes.totalChapters = freshTotal;
    try {
      await actions.updateEntry.mutateAsync({ entry: editing, changes });
      setEditing(null);setNotice('Reading progress saved.');setError('');
    } catch (cause) {setModalError(getErrorMessage(cause));}
  }
  async function increment(entry) {
    setError('');setNotice('');
    try {
      const { finished, started } = await incrementChapter(actions.updateEntry, entry, queryClient);
      setNotice(finished ? 'Last chapter read. Marked Completed.' :
      started ? 'One more chapter. Moved to Reading.' : 'One more chapter. Progress saved.');
    } catch (cause) {setError(getErrorMessage(cause));}
  }
  async function saveList() {
    setModalError('');
    try {
      if (renameId) await actions.renameList.mutateAsync({ id: renameId, name: listName });else
      await actions.addList.mutateAsync(listName);
      setListName('');setRenameId(null);setNotice('Reading list saved.');
    } catch (cause) {setModalError(getErrorMessage(cause));}
  }
  async function confirmDelete() {
    if (!confirmation) return;
    setModalError('');
    try {
      if (confirmation.kind === 'entry') await actions.removeEntry.mutateAsync(confirmation.id);else
      {
        await actions.removeList.mutateAsync(confirmation.id);
        if (listId === confirmation.id) setListId('all');
      }
      setConfirmation(null);setNotice(confirmation.kind === 'entry' ? 'Title removed from your library.' : 'List removed. Its titles are still in your library.');setError('');
    } catch (cause) {setModalError(getErrorMessage(cause));}
  }
  function closeLists() {
    if (busy) return;
    setManageLists(false);setRenameId(null);setListName('');
  }
  const refresh = () => {void entries.refetch();void lists.refetch();};
  const header = <View style={styles.header}>
    <PageHeader eyebrow="PanelPaw / library" title="My library" subtitle="Your saved titles, lists, and reading progress."
    action={<View style={{ flexDirection: 'row' }}><ThemeToggle /><IconButton name="options-outline" label="Manage tracker connection" onPress={() => router.push('/connection')} /></View>} />
    {!connection.isReady ? <ActivityIndicator color={colors.accent} /> : !connection.isConfigured ?
    <Notice title="Connect your library" message="Connect your tracker to save titles and pick up exactly where you left off." actionLabel="Connect my library" onAction={() => router.push('/connection')} /> :
    <>
        <View style={styles.stats}>{[
        ['SAVED', allEntries.length, 'book-outline'],
        ['READING', allEntries.filter((entry) => entry.status === 'reading').length, 'bookmark-outline'],
        ['CHAPTERS', allEntries.reduce((sum, entry) => sum + entry.progress, 0), 'layers-outline']].
        map(([label, count, icon]) => <View key={String(label)} style={styles.stat}>
          <Ionicons name={icon} size={19} color={colors.accent} /><Text style={styles.statNumber}>{entriesLoaded ? count : '–'}</Text><Text style={styles.statLabel}>{label}</Text>
        </View>)}</View>
        <View style={styles.search}><Ionicons name="search-outline" size={20} color={colors.muted} />
          <TextInput accessibilityLabel="Search saved titles" value={query} onChangeText={setQuery} placeholder="Search saved titles" placeholderTextColor={colors.muted} style={styles.searchInput} /></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label="All titles" selected={status === 'all'} onPress={() => setStatus('all')} />
          {READING_STATUSES.map((value) => <Chip key={value} label={STATUS_LABELS[value]} selected={status === value} onPress={() => setStatus(value)} />)}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chips, { alignItems: 'center' }]}>
          <Text style={styles.label}>SORT BY</Text>
          {SORTS.map((item) => <Chip key={item.value} label={item.label} selected={sort === item.value} onPress={() => setSort(item.value)} />)}
        </ScrollView>
        <SectionHeading title="Reading lists" action="Manage" onAction={() => {setManageLists(true);setModalError('');}} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label="Everything" selected={listId === 'all'} onPress={() => setListId('all')} />
          <Chip label="Unfiled" selected={listId === 'unfiled'} onPress={() => setListId('unfiled')} />
          {allLists.map((list) => <Chip key={list.id} label={list.name} selected={listId === list.id} onPress={() => setListId(list.id)} />)}
        </ScrollView>
        {entries.isError && allEntries.length > 0 ? <Notice title="Could not refresh your library" message={'Showing the titles loaded earlier. ' + getErrorMessage(entries.error)} tone="error" actionLabel={entries.isFetching ? undefined : 'Try again'} onAction={refresh} /> : null}
        {lists.isError ? <Notice title="Lists could not load" message={getErrorMessage(lists.error)} tone="error" actionLabel="Retry lists" onAction={() => void lists.refetch()} /> : null}
        {error ? <Notice title="Change not saved" message={error} tone="error" /> : null}
        {notice ? <Text accessibilityLiveRegion="polite" style={styles.success}>{notice}</Text> : null}
        <SectionHeading title={selectedList?.name ?? 'On your shelf'} subtitle={entriesLoaded ? visible.length + (visible.length === 1 ? ' saved title' : ' saved titles') : undefined} />
      </>}
  </View>;

  return <SafeAreaView edges={['top', 'left', 'right']} style={styles.safe}>
    <ScreenEnter><FlatList data={connection.isConfigured ? visible : []} keyExtractor={(item) => item.id}
    contentContainerStyle={styles.content} ListHeaderComponent={header} ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
    refreshControl={connection.isConfigured ? <RefreshControl refreshing={entries.isRefetching || lists.isRefetching} onRefresh={refresh} tintColor={colors.accent} /> : undefined}
    ListEmptyComponent={connection.isConfigured ? entries.isPending ? <ActivityIndicator color={colors.accent} style={{ padding: 36 }} /> : entries.isError && !allEntries.length ?
    <View style={styles.errorStack}><Notice title="Could not load your library" message={getErrorMessage(entries.error)} tone="error" actionLabel="Try again" onAction={refresh} />
          <Button label="Check connection settings" variant="secondary" icon="options-outline" onPress={() => router.push('/connection')} /></View> :
    <View style={styles.empty}><EmptyArt />
          <Text style={styles.emptyTitle}>{allEntries.length ? 'No matching stories' : 'No saved titles yet'}</Text>
          <Text style={styles.body}>{allEntries.length ? 'Try another filter or search.' : 'Discover a manga or manhwa and add it to your library.'}</Text>
          <Button label="Explore titles" variant="secondary" onPress={() => router.push('/')} /></View> : null}
    renderItem={({ item, index }) => <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 45).duration(320)} style={styles.entry}>
        <Pressable accessibilityRole="button" accessibilityLabel={'View ' + item.title} onPress={() => router.push('/title/' + item.mangaId)}>
          {({ pressed, hovered }) => <Cover uri={item.imageUrl} title={item.title} width={80} height={118} lifted={pressed || hovered} stamp={item.status === 'completed'} />}</Pressable>
        <View style={styles.entryBody}>
          <Text style={styles.format}>{item.format.toUpperCase()} · {STATUS_LABELS[item.status]}</Text>
          <Pressable accessibilityRole="button" onPress={() => router.push('/title/' + item.mangaId)}><Text numberOfLines={2} style={styles.title}>{item.title}</Text></Pressable>
          <Text style={styles.body}>Chapter {item.progress}{item.totalChapters !== null ? ' / ' + item.totalChapters : ' · ongoing length'}</Text>
          <ProgressBar value={item.progress} max={item.totalChapters} label={item.title + ' reading progress'} />
          <View style={styles.entryActions}>
            <Button label="+1 chapter" variant="secondary" disabled={busy || item.totalChapters !== null && item.progress >= item.totalChapters} onPress={() => void increment(item)} />
            <IconButton name="create-outline" disabled={busy} label={'Edit ' + item.title} onPress={() => openEditor(item)} />
            <IconButton name="trash-outline" disabled={busy} label={'Remove ' + item.title} onPress={() => {setConfirmation({ kind: 'entry', id: item.id, title: item.title });setModalError('');}} />
          </View>
        </View>
      </Animated.View>} /></ScreenEnter>
    <Modal visible={Boolean(editing)} transparent animationType="fade" onRequestClose={() => {if (!busy) setEditing(null);}}>
      <KeyboardAvoidingView style={styles.scrim} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><SafeAreaView style={styles.modalCard}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.modalContent}>
        <SectionHeading title="Edit progress" action="Close" onAction={() => {if (!busy) setEditing(null);}} />
        <Text style={styles.title}>{editing?.title}</Text>
        <Text style={styles.label}>CHAPTERS READ</Text><TextInput accessibilityLabel="Chapters read" keyboardType="number-pad" value={progress} editable={!busy}
            onChangeText={setProgress} style={styles.input} />
        <Text style={styles.label}>READING STATUS</Text><View style={styles.wrap}>{READING_STATUSES.map((value) => <Chip key={value} label={STATUS_LABELS[value]} selected={editStatus === value} onPress={() => {
          setEditStatus(value);
          if (value === 'completed' && editing?.totalChapters != null) setProgress(String(editing.totalChapters));
        }} />)}</View>
        <Text style={styles.label}>READING LIST</Text>
        {lists.isError ? <Notice title="Lists could not load" message={getErrorMessage(lists.error)} tone="error" actionLabel="Retry lists" onAction={() => void lists.refetch()} /> : null}<View style={styles.wrap}><Chip label="Unfiled" selected={!editList} onPress={() => setEditList(null)} />
          {allLists.map((list) => <Chip key={list.id} label={list.name} selected={editList === list.id} onPress={() => setEditList(list.id)} />)}
          {editing?.listId && !allLists.some((list) => list.id === editing.listId) ?
          <Chip label="Saved list" selected={editList === editing.listId} onPress={() => setEditList(editing.listId)} /> : null}</View>
        {listBlocked ? <Text style={styles.body}>Waiting for your reading lists before the list can change. Pick the saved list to save progress now.</Text> : null}
        {modalError ? <Notice title="Check your update" message={modalError} tone="error" /> : null}
        <Button label="Save progress" onPress={saveEntry} loading={busy} disabled={listBlocked} />
      </ScrollView></SafeAreaView></KeyboardAvoidingView>
    </Modal>
    <Modal visible={manageLists && !confirmation} transparent animationType="fade" onRequestClose={closeLists}>
      <KeyboardAvoidingView style={styles.scrim} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><SafeAreaView style={styles.modalCard}><ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
        <SectionHeading title="Your reading lists" action="Done" onAction={closeLists} />
        <Text style={styles.body}>Create, rename, or remove a reading list.</Text>
        {lists.isError ? <Notice title="Lists could not load" message={getErrorMessage(lists.error)} tone="error" actionLabel="Retry lists" onAction={() => void lists.refetch()} /> : null}
        {allLists.map((list) => <View key={list.id} style={styles.listRow}><Ionicons name="folder-outline" size={20} color={colors.accent} /><Text style={[styles.title, { flex: 1 }]}>{list.name}</Text>
          <IconButton name="create-outline" disabled={busy} label={'Rename ' + list.name} onPress={() => {setRenameId(list.id);setListName(list.name);}} />
          <IconButton name="trash-outline" disabled={busy} label={'Delete list ' + list.name} onPress={() => {setConfirmation({ kind: 'list', id: list.id, title: list.name });setModalError('');}} /></View>)}
        <Text style={styles.label}>{renameId ? 'RENAME LIST' : 'CREATE A LIST'}</Text>
        <TextInput accessibilityLabel="Reading list name" placeholder="Weekend reads" placeholderTextColor={colors.muted} maxLength={50}
            value={listName} onChangeText={setListName} style={styles.input} editable={!busy} />
        {modalError ? <Notice title="List not saved" message={modalError} tone="error" /> : null}
        <Button label={renameId ? 'Save list name' : 'Create reading list'} icon="add-outline" onPress={saveList} loading={busy} disabled={!listName.trim() || lists.isError || lists.isPending} />
        {renameId ? <Button label="Cancel rename" variant="ghost" onPress={() => {setRenameId(null);setListName('');}} /> : null}
      </ScrollView></SafeAreaView></KeyboardAvoidingView>
    </Modal>
    <Modal visible={Boolean(confirmation)} transparent animationType="fade" onRequestClose={() => {if (!busy) setConfirmation(null);}}>
      <KeyboardAvoidingView style={styles.scrim} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><View style={[styles.modalCard, styles.modalContent]}>
        <Text style={styles.emptyTitle}>Remove {confirmation?.kind === 'list' ? 'this list' : 'this title'}?</Text>
        <Text style={styles.title}>{confirmation?.title}</Text>
        <Text style={styles.body}>{confirmation?.kind === 'list' ? 'The list will be deleted. Its saved titles will move to Unfiled.' : 'This deletes the saved title and its reading progress from your tracker.'}</Text>
        {modalError ? <Notice title="Could not finish removal" message={modalError} tone="error" /> : null}
        <Button label="Remove" variant="danger" icon="trash-outline" loading={busy} onPress={confirmDelete} />
        <Button label="Keep it" variant="ghost" disabled={busy} onPress={() => setConfirmation(null)} />
      </View></KeyboardAvoidingView>
    </Modal>
  </SafeAreaView>;
}
const makeStyles = (colors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background }, content: { padding: 20, paddingBottom: 35, width: '100%', maxWidth: 1000, alignSelf: 'center' },
  header: { gap: 22, paddingBottom: 22 }, stats: { borderBottomWidth: 1, borderColor: colors.border, paddingVertical: 20, flexDirection: 'row' },
  stat: { flex: 1, gap: 8, alignItems: 'center' }, statNumber: { fontVariant: ['tabular-nums'], fontSize: 28, fontFamily: fonts.medium, color: colors.accent }, statLabel: { fontSize: 11, letterSpacing: 0.8, color: colors.accent, fontFamily: fonts.bold },
  search: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, minHeight: 52, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.border, borderRadius: 6, gap: 10 },
  searchInput: { fontFamily: fonts.regular, flex: 1, minHeight: 50, fontSize: 16, color: colors.ink }, chips: { gap: 8 }, errorStack: { gap: 10 }, wrap: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  entry: { flexDirection: 'row', gap: 16, paddingVertical: 18, borderBottomWidth: 1, borderColor: colors.border },
  entryBody: { flex: 1, gap: 7 }, format: { color: colors.highlight, fontSize: 11, letterSpacing: 0.4, fontFamily: fonts.bold },
  title: { fontSize: 16, fontFamily: fonts.bold, color: colors.ink, lineHeight: 22 }, body: { fontFamily: fonts.regular, color: colors.muted, fontSize: 14, lineHeight: 22 },
  entryActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 0 }, empty: { paddingVertical: 34, gap: 16, alignItems: 'center' }, emptyTitle: { fontSize: 24, color: colors.ink, fontFamily: fonts.bold },
  success: { fontFamily: fonts.regular, color: colors.accent, fontSize: 13 }, scrim: { flex: 1, backgroundColor: colors.scrim, justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: colors.background, borderRadius: 8, maxHeight: '90%', width: '100%', maxWidth: 540, alignSelf: 'center', overflow: 'hidden' },
  modalContent: { padding: 24, gap: 20 }, label: { fontSize: 11, color: colors.muted, fontFamily: fonts.semibold, letterSpacing: 0.6 },
  input: { fontFamily: fonts.regular, minHeight: 50, padding: 14, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.border, borderRadius: 6, color: colors.ink, fontSize: 16 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 6 }
});
