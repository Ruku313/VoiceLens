export async function POST(req: Request) {
    const formData = await req.formData();
    const res = await fetch(`${process.env.MODEL_URL}/predict`, {
        method: 'POST',
        body: formData,
    });
    return Response.json(await res.json());
}
