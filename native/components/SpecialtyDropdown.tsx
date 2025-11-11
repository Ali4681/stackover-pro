// components/SpecialtyDropdown.tsx
import { useState } from "react";
import { SPECIALTY_CATEGORIES } from "../constants/specialties";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface SpecialtyDropdownProps {
  selected: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  categories?: { name: string; items: string[] }[];
}

export default function SpecialtyDropdown({
  selected,
  onChange,
  placeholder = "Choose specialties",
  categories,
}: SpecialtyDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const data = categories && categories.length ? categories : SPECIALTY_CATEGORIES;

  const toggle = (value: string) => {
    const current = new Set(selected);
    if (current.has(value)) current.delete(value);
    else current.add(value);
    onChange(Array.from(current));
  };

  const removeSpecialty = (specialty: string) => {
    onChange(selected.filter((s) => s !== specialty));
  };

  return (
    <View style={styles.container}>
      {selected.length > 0 && (
        <View style={styles.tagsContainer}>
          {selected.map((specialty) => (
            <View key={specialty} style={styles.tag}>
              <Text style={styles.tagText}>{specialty}</Text>
              <TouchableOpacity
                onPress={() => removeSpecialty(specialty)}
                style={styles.tagRemove}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Text style={styles.tagRemoveText}>×</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      <TouchableOpacity onPress={() => setIsOpen(true)} style={styles.dropdownButton}>
        <Text style={styles.dropdownButtonText}>
          {selected.length > 0
            ? `${selected.length} selected${selected[0] ? ` – ${selected[0]}` : ""}`
            : placeholder}
        </Text>
        <Text style={styles.chevron}>▾</Text>
      </TouchableOpacity>

      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsOpen(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={styles.modalContent}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Specialties</Text>
              <TouchableOpacity onPress={() => setIsOpen(false)} style={styles.closeButton}>
                <Text style={styles.closeButtonText}>Done</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.scrollView}>
              {data.map((cat, idx) => (
                <View key={cat.name} style={styles.categoryContainer}>
                  {idx > 0 && <View style={styles.divider} />}
                  <Text style={styles.categoryTitle}>{cat.name}</Text>
                  <View style={styles.itemsContainer}>
                    {cat.items.map((item) => {
                      const checked = selected.includes(item);
                      return (
                        <TouchableOpacity
                          key={`${cat.name}-${item}`}
                          onPress={() => toggle(item)}
                          style={[styles.item, checked && styles.itemSelected]}
                        >
                          <Text style={styles.checkbox}>{checked ? "✓" : ""}</Text>
                          <Text style={[styles.itemText, checked && styles.itemTextSelected]}>
                            {item}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ))}
              <View style={{ height: 20 }} />
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  tagsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EEF2FF",
    borderColor: "#C7D2FE",
    borderWidth: 1,
    borderRadius: 999,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 6,
    gap: 6,
  },
  tagText: {
    color: "#4338CA",
    fontSize: 13,
    fontWeight: "600",
  },
  tagRemove: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#C7D2FE",
    alignItems: "center",
    justifyContent: "center",
  },
  tagRemoveText: {
    color: "#4338CA",
    fontSize: 16,
    fontWeight: "600",
    marginTop: -2,
  },
  dropdownButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
    padding: 12,
    borderRadius: 10,
  },
  dropdownButtonText: {
    color: "#111827",
    fontWeight: "600",
    flex: 1,
  },
  chevron: {
    color: "#6B7280",
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 14,
    maxHeight: "80%",
    overflow: "hidden",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  closeButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  closeButtonText: {
    color: "#6366F1",
    fontWeight: "700",
    fontSize: 16,
  },
  scrollView: {
    maxHeight: "100%",
  },
  categoryContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  divider: {
    height: 1,
    backgroundColor: "#F3F4F6",
    marginBottom: 12,
  },
  categoryTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6B7280",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  itemsContainer: {
    gap: 8,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 8,
  },
  itemSelected: {
    borderColor: "#6366F1",
    backgroundColor: "#EEF2FF",
  },
  checkbox: {
    width: 18,
    fontSize: 14,
    fontWeight: "600",
    color: "#6366F1",
  },
  itemText: {
    color: "#111827",
    fontSize: 15,
    flex: 1,
  },
  itemTextSelected: {
    fontWeight: "600",
    color: "#4338CA",
  },
});


