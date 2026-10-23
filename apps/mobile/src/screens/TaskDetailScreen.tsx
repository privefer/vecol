import React, { useState } from 'react';
import { View, Text, Button, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import axios from 'axios';

// Supongamos que recibimos publicacionId y el JWT por props/navegación o context
export const TaskDetailScreen = ({ route }) => {
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);

  // Mocks por ejemplo
  const publicacionId = route?.params?.taskId || 'uuid-de-la-tarea';
  const token = 'jwt-guardado-en-expo-secure-store'; 

  const handleSelectDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*', // Permitir PDF, docx, etc.
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const file = result.assets[0];
      setSelectedFile(file);
    } catch (error) {
      Alert.alert('Error', 'No se pudo seleccionar el archivo');
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      Alert.alert('Aviso', 'Primero debes seleccionar un archivo');
      return;
    }

    setLoading(true);

    const formData = new FormData();
    formData.append('file', {
      uri: selectedFile.uri,
      name: selectedFile.name,
      type: selectedFile.mimeType || 'application/octet-stream',
    } as any);
    
    formData.append('publicacionId', publicacionId);

    try {
      const response = await axios.post('https://api.virgendelcarmen.edu.pe/entregas', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${token}`,
        },
      });

      Alert.alert('¡Éxito!', 'Tu tarea ha sido entregada correctamente.');
      setSelectedFile(null);
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Hubo un problema al subir tu tarea. Inténtalo más tarde.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Detalles de la Tarea</Text>
      <Text style={styles.description}>
        Sube aquí tu resolución en formato PDF o Word antes de la fecha límite.
      </Text>

      <View style={styles.card}>
        <Button title="Seleccionar Archivo" onPress={handleSelectDocument} />
        {selectedFile && (
          <Text style={styles.fileName}>Archivo seleccionado: {selectedFile.name}</Text>
        )}
      </View>

      <View style={styles.submitSection}>
        {loading ? (
          <ActivityIndicator size="large" color="#0000ff" />
        ) : (
          <Button title="Subir Tarea" color="#28a745" onPress={handleUpload} />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f5f5f5' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 10, color: '#333' },
  description: { fontSize: 16, marginBottom: 20, color: '#666' },
  card: { padding: 20, backgroundColor: '#fff', borderRadius: 10, elevation: 2, marginBottom: 20 },
  fileName: { marginTop: 10, fontStyle: 'italic', color: '#555' },
  submitSection: { marginTop: 20 },
});
