import { spawn } from 'node:child_process';

export type VideoWriter = {
    hasEnded(): boolean;
    add(picture: Buffer): Promise<void>;
    /** Throws what ffmpeg said when the video is not whole. */
    finish(): Promise<void>;
    stop(): Promise<void>;
};

export function startVideo({ file, fps, sound }: { file: string; fps: number; sound?: string }): VideoWriter {
    const ffmpeg = spawn('ffmpeg', ffmpegArguments({ file, fps, sound }), { stdio: ['pipe', 'ignore', 'pipe'] });
    let printed = '';
    ffmpeg.stderr.on('data', (chunk) => (printed += chunk));
    // How ffmpeg ended says more than the error of a write.
    ffmpeg.stdin.on('error', () => {});
    const hasRoom = () => new Promise((resolve) => ffmpeg.stdin.once('drain', resolve));
    let hasEnded = false;
    const failure = new Promise<string | undefined>((resolve) => {
        ffmpeg.on('error', (error) => resolve(error.message));
        ffmpeg.on('close', (status) =>
            resolve(
                status === 0 ? undefined : printed.trim().split('\n').at(-1) || `ffmpeg ended with status ${status}`,
            ),
        );
    }).finally(() => (hasEnded = true));
    return {
        hasEnded: () => hasEnded,
        async add(picture) {
            // When ffmpeg has ended early, the pipe will never ask for more.
            if (!ffmpeg.stdin.write(picture)) await Promise.race([hasRoom(), failure]);
        },
        async finish() {
            ffmpeg.stdin.end();
            const reason = await failure;
            if (reason !== undefined) throw new Error(`the video could not be written: ${reason}`);
        },
        async stop() {
            if (!hasEnded) ffmpeg.kill();
            await failure;
        },
    };
}

function ffmpegArguments({ file, fps, sound }: { file: string; fps: number; sound?: string }): string[] {
    const pictures = `-f image2pipe -framerate ${fps} -c:v mjpeg -i -`.split(' ');
    const voice = sound ? ['-i', sound, ...'-c:a aac -b:a 128k'.split(' ')] : [];
    // yuv420p opens in every player; faststart plays before all of the file is there.
    const video = '-c:v libx264 -pix_fmt yuv420p -crf 20 -movflags +faststart -f mp4'.split(' ');
    return ['-y', '-loglevel', 'error', ...pictures, ...voice, ...video, file];
}
