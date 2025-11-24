// app/api/upload/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'ไม่พบไฟล์' },
        { status: 400 }
      );
    }

    // ตรวจสอบประเภทไฟล์
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'image/jpeg',
      'image/jpg',
      'image/png',
    ];

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'ประเภทไฟล์ไม่ถูกต้อง รองรับเฉพาะ PDF, DOC, DOCX, XLS, XLSX, JPG, PNG' },
        { status: 400 }
      );
    }

    // ตรวจสอบขนาดไฟล์ (50MB)
    if (file.size > 50 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'ไฟล์ใหญ่เกินไป ขนาดสูงสุด 50MB' },
        { status: 400 }
      );
    }

    // สร้างชื่อไฟล์ที่ไม่ซ้ำกัน
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 8);
    const originalName = file.name
      .replace(/\s+/g, '_')
      .replace(/[^a-zA-Z0-9._-ก-๙]/g, ''); // รองรับภาษาไทย
    const fileName = `${timestamp}_${randomString}_${originalName}`;

    // แปลง File เป็น Buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // กำหนด path สำหรับเก็บไฟล์
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    const filePath = path.join(uploadsDir, fileName);

    // สร้างโฟลเดอร์ถ้ายังไม่มี
    try {
      await mkdir(uploadsDir, { recursive: true });
    } catch (error) {
      // โฟลเดอร์มีอยู่แล้ว
    }

    // บันทึกไฟล์
    await writeFile(filePath, buffer);

    // สร้าง URL สำหรับเข้าถึงไฟล์ (เก็บใน Firestore)
    const fileUrl = `/uploads/${fileName}`;

    console.log('✅ อัพโหลดไฟล์สำเร็จ:', fileName);

    return NextResponse.json({
      success: true,
      fileUrl: fileUrl, // URL ที่จะเก็บใน Firestore
      fileName: file.name, // ชื่อไฟล์เดิม
      fileSize: file.size,
    });
  } catch (error: any) {
    console.error('❌ Upload error:', error);
    return NextResponse.json(
      { error: error.message || 'เกิดข้อผิดพลาด' },
      { status: 500 }
    );
  }
}