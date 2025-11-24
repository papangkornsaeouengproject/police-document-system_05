// lib/firebaseUtils.ts
import { db } from './firebase';
import {
  collection,
  addDoc,
  getDocs,
  getDoc,
  doc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';

// ============================================
// อัพโหลดไฟล์ไปยัง /api/upload
// ============================================
export async function uploadFile(file: File): Promise<string> {
  try {
    console.log('📤 กำลังอัพโหลดไฟล์:', file.name);

    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'ไม่สามารถอัพโหลดไฟล์ได้');
    }

    const data = await response.json();
    console.log('✅ อัพโหลดสำเร็จ:', data.fileUrl);
    
    return data.fileUrl; // คืนค่า URL: /uploads/xxxxx_filename.ext
  } catch (error: any) {
    console.error('❌ Error uploading file:', error);
    throw new Error(error.message || 'เกิดข้อผิดพลาดในการอัพโหลด');
  }
}

// ============================================
// บันทึกข้อมูลเอกสารลง Firestore
// ============================================
export async function saveDocument(
  documentName: string,
  documentType: string,
  description: string,
  officer: string,
  userId: string,
  fileUrl: string,
  fileName: string,
  fileSize: number
): Promise<string> {
  try {
    console.log('💾 กำลังบันทึกข้อมูลลง Firestore...');

    const docRef = await addDoc(collection(db, 'documents'), {
      documentName,
      documentType,
      description,
      officer,
      userId,
      fileUrl, // เก็บ URL: /uploads/xxxxx_filename.ext
      fileName,
      fileSize,
      status: 'pending',
      uploadedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    console.log('✅ บันทึกข้อมูลสำเร็จ ID:', docRef.id);
    return docRef.id;
  } catch (error: any) {
    console.error('❌ Error saving document:', error);
    throw new Error('ไม่สามารถบันทึกข้อมูลได้');
  }
}

// ============================================
// ดึงเอกสารทั้งหมด
// ============================================
export async function getAllDocuments() {
  try {
    const q = query(collection(db, 'documents'), orderBy('uploadedAt', 'desc'));
    const querySnapshot = await getDocs(q);

    return querySnapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        documentName: data.documentName || '',
        documentType: data.documentType || '',
        description: data.description || '',
        officer: data.officer || '',
        userId: data.userId || '',
        fileUrl: data.fileUrl || '',
        fileName: data.fileName || '',
        fileSize: data.fileSize || 0,
        status: data.status || 'pending',
        uploadedAt:
          data.uploadedAt instanceof Timestamp
            ? data.uploadedAt.toDate()
            : new Date(),
        createdAt:
          data.createdAt instanceof Timestamp
            ? data.createdAt.toDate()
            : new Date(),
      };
    });
  } catch (error) {
    console.error('❌ Error getting documents:', error);
    throw error;
  }
}

// ============================================
// ดึงเอกสารตาม ID
// ============================================
export async function getDocumentById(id: string) {
  try {
    const docRef = doc(db, 'documents', id);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      throw new Error('ไม่พบเอกสาร');
    }

    const data = docSnap.data();
    return {
      id: docSnap.id,
      documentName: data.documentName || '',
      documentType: data.documentType || '',
      description: data.description || '',
      officer: data.officer || '',
      userId: data.userId || '',
      fileUrl: data.fileUrl || '',
      fileName: data.fileName || '',
      fileSize: data.fileSize || 0,
      status: data.status || 'pending',
      uploadedAt:
        data.uploadedAt instanceof Timestamp
          ? data.uploadedAt.toDate()
          : new Date(),
      createdAt:
        data.createdAt instanceof Timestamp
          ? data.createdAt.toDate()
          : new Date(),
    };
  } catch (error) {
    console.error('❌ Error getting document:', error);
    throw error;
  }
}

// ============================================
// อัปเดตสถานะเอกสาร
// ============================================
export async function updateDocumentStatus(
  id: string,
  status: 'approved' | 'rejected' | 'pending'
) {
  try {
    const docRef = doc(db, 'documents', id);
    await updateDoc(docRef, {
      status,
      updatedAt: serverTimestamp(),
    });
    console.log('✅ อัปเดตสถานะสำเร็จ');
  } catch (error) {
    console.error('❌ Error updating status:', error);
    throw error;
  }
}

// ============================================
// ลบเอกสาร
// ============================================
export async function deleteDocument(id: string) {
  try {
    const docRef = doc(db, 'documents', id);
    await deleteDoc(docRef);
    console.log('✅ ลบเอกสารสำเร็จ');
  } catch (error) {
    console.error('❌ Error deleting document:', error);
    throw error;
  }
}