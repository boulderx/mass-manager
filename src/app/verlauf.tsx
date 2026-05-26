import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BavColors } from '@/constants/theme';
import type { HistoryEntry } from '@/store/history-store';
import { useHistory } from '@/store/history-store';

const fmt = (n: number) => n.toFixed(2).replace('.', ',') + ' €';

function timeAgo(timestamp: number): string {
  const mins = Math.floor((Date.now() - timestamp) / 60000);
  if (mins < 1) return 'gerade eben';
  if (mins < 60) return `vor ${mins} Min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `vor ${hours} Std`;
  return new Date(timestamp).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function HistoryCard({ entry }: { entry: HistoryEntry }) {
  const itemTotal = entry.items.reduce((s, i) => s + i.qty * i.price, 0);

  return (
    <View style={styles.card}>
      {/* Card header */}
      <View style={styles.cardHeader}>
        <View style={styles.tableBox}>
          <Text style={styles.tableNum}>{entry.tableLabel}</Text>
        </View>
        <View style={styles.cardHeaderMid}>
          <Text style={styles.cardTableLabel}>Tisch {entry.tableLabel}</Text>
          <Text style={styles.cardTime}>{timeAgo(entry.timestamp)}</Text>
        </View>
        <Text style={styles.cardItemTotal}>{fmt(itemTotal)}</Text>
      </View>

      {/* Items */}
      <View style={styles.itemList}>
        {entry.items.map((item, i) => (
          <View key={i} style={styles.itemRow}>
            <Text style={styles.itemQty}>{item.qty}×</Text>
            <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
            <Text style={styles.itemTotal}>{fmt(item.qty * item.price)}</Text>
          </View>
        ))}
      </View>

      {/* Payment block */}
      <View style={styles.payBlock}>
        <View style={styles.payRow}>
          <Text style={styles.payLabel}>Zu zahlen</Text>
          <Text style={styles.payValue}>{fmt(entry.due)}</Text>
        </View>
        <View style={styles.payRow}>
          <View style={styles.payLabelRow}>
            <Text style={styles.payLabel}>Kunde zahlt</Text>
            {entry.tip > 0 && (
              <View style={styles.tipBadge}>
                <Text style={styles.tipText}>+ {fmt(entry.tip)} TG</Text>
              </View>
            )}
          </View>
          <Text style={styles.payValue}>{fmt(entry.customerPays)}</Text>
        </View>
        <View style={styles.payRow}>
          <Text style={styles.payLabel}>Erhalten</Text>
          <Text style={styles.payValue}>{fmt(entry.received)}</Text>
        </View>
        <View style={[styles.payRow, styles.payRowChange]}>
          <Text style={styles.changeLabel}>Wechselgeld</Text>
          <Text style={[styles.changeValue, entry.change > 0 && styles.changePositive]}>
            {fmt(entry.change)}
          </Text>
        </View>
      </View>
    </View>
  );
}

export default function VerlaufScreen() {
  const router = useRouter();
  const { history } = useHistory();

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.appBar}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Verlauf</Text>
        <View style={styles.entryCount}>
          <Text style={styles.entryCountText}>{history.length}/20</Text>
        </View>
      </View>

      {history.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>🧾</Text>
          <Text style={styles.emptyText}>Noch keine abgeschlossenen Bestellungen</Text>
        </View>
      ) : (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          {history.map((entry) => (
            <HistoryCard key={entry.id} entry={entry} />
          ))}
          <Text style={styles.footer}>Es werden maximal 20 Einträge gespeichert.</Text>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BavColors.paper },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1.5,
    borderBottomColor: BavColors.ink,
    backgroundColor: '#fff',
  },
  back: { fontSize: 24, color: BavColors.ink, width: 40 },
  title: { fontSize: 20, fontWeight: '700', color: BavColors.ink },
  entryCount: {
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    backgroundColor: BavColors.paper,
    minWidth: 40,
    alignItems: 'center',
  },
  entryCountText: { fontSize: 12, color: BavColors.inkSoft, fontWeight: '600' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyIcon: { fontSize: 48 },
  emptyText: { fontSize: 15, color: BavColors.inkSoft, textAlign: 'center', paddingHorizontal: 32 },
  scroll: { flex: 1 },
  scrollContent: { padding: 12, gap: 12, paddingBottom: 24 },
  footer: { textAlign: 'center', fontSize: 12, color: BavColors.inkSoft, marginTop: 4 },

  // Card
  card: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    borderRadius: 10,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  tableBox: {
    minWidth: 40,
    height: 40,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: BavColors.ink,
    backgroundColor: BavColors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  tableNum: { fontSize: 16, fontWeight: '700', color: '#fff' },
  cardHeaderMid: { flex: 1 },
  cardTableLabel: { fontSize: 15, fontWeight: '700', color: BavColors.ink },
  cardTime: { fontSize: 12, color: BavColors.inkSoft, marginTop: 1 },
  cardItemTotal: { fontSize: 15, fontWeight: '700', color: BavColors.ink },

  // Items
  itemList: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 3,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
    borderStyle: 'dashed',
  },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  itemQty: { fontSize: 13, color: BavColors.inkSoft, width: 24, textAlign: 'right' },
  itemName: { flex: 1, fontSize: 14, color: BavColors.ink },
  itemTotal: { fontSize: 14, color: BavColors.ink, fontWeight: '600' },

  // Payment block
  payBlock: { padding: 10, gap: 5 },
  payRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  payRowChange: {
    borderTopWidth: 1.5,
    borderTopColor: BavColors.ink,
    paddingTop: 6,
    marginTop: 2,
  },
  payLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  payLabel: { fontSize: 13, color: BavColors.inkSoft },
  payValue: { fontSize: 14, fontWeight: '600', color: BavColors.ink },
  tipBadge: {
    backgroundColor: BavColors.beerTile,
    borderWidth: 1,
    borderColor: BavColors.ink,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  tipText: { fontSize: 11, color: BavColors.ink },
  changeLabel: { fontSize: 15, fontWeight: '700', color: BavColors.ink },
  changeValue: { fontSize: 22, fontWeight: '700', color: BavColors.ink },
  changePositive: { color: BavColors.green },
});