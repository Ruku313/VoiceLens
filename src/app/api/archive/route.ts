import { NextResponse } from 'next/server';
// Notice the updated import name and the exact file name spelling!
import { supabaseService } from '@/lib/supabaseServiceClient'; 

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const analysis_id = searchParams.get('id');

    if (!analysis_id) {
      return NextResponse.json({ error: "Analysis ID is required" }, { status: 400 });
    }

    // Execute the Supabase delete command using the admin service client
    const { error } = await supabaseService
      .from('audio_analyses')
      .delete()
      .eq('analysis_id', analysis_id);

    if (error) {
      console.error("Supabase deletion error:", error);
      throw error;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete route error:", error);
    return NextResponse.json({ error: "Failed to delete record" }, { status: 500 });
  }
}