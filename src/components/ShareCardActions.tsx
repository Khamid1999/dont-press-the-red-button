import { useState } from 'react';
import { Check, Copy, Link2, Share2 } from 'lucide-react';
import { ShareManager } from '../utils/ShareManager';
import { SoundManager } from '../utils/SoundManager';

interface ShareCardActionsProps {
  secondsSurvived: number;
  won: boolean;
}

export function ShareCardActions({ secondsSurvived, won }: ShareCardActionsProps) {
  const [feedback, setFeedback] = useState<'none' | 'result' | 'link' | 'shared'>('none');

  const handleChallengeFriend = async () => {
    SoundManager.playClickUi();
    const outcome = await ShareManager.shareNative(secondsSurvived, won);
    if (outcome === 'shared') {
      setFeedback('shared');
    } else if (outcome === 'copied') {
      setFeedback('result');
    }
    window.setTimeout(() => setFeedback('none'), 2200);
  };

  const handleCopyResult = async () => {
    SoundManager.playClickUi();
    const payload = ShareManager.createPayload(secondsSurvived, won);
    const ok = await ShareManager.copyText(payload.text);
    if (ok) {
      setFeedback('result');
      window.setTimeout(() => setFeedback('none'), 2200);
    }
  };

  const handleCopyLink = async () => {
    SoundManager.playClickUi();
    const payload = ShareManager.createPayload(secondsSurvived, won);
    const ok = await ShareManager.copyText(payload.url);
    if (ok) {
      setFeedback('link');
      window.setTimeout(() => setFeedback('none'), 2200);
    }
  };

  const twitterUrl = ShareManager.getTwitterShareUrl(secondsSurvived, won);
  const whatsappUrl = ShareManager.getWhatsAppShareUrl(secondsSurvived, won);

  return (
    <div className="w-full space-y-3">
      <button
        type="button"
        onClick={handleChallengeFriend}
        className="w-full flex items-center justify-center gap-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-zinc-950 font-display font-extrabold text-base py-3 px-5 transition-colors cursor-pointer whitespace-nowrap"
      >
        <Share2 className="w-4 h-4 shrink-0" />
        <span>
          {feedback === 'shared'
            ? 'Challenge Shared!'
            : feedback === 'result'
              ? 'Challenge Copied!'
              : 'Challenge a Friend'}
        </span>
      </button>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button
          type="button"
          onClick={handleCopyResult}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-semibold py-2.5 px-3 transition-colors cursor-pointer whitespace-nowrap"
        >
          {feedback === 'result' ? (
            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          ) : (
            <Copy className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{feedback === 'result' ? 'Copied!' : 'Copy Result'}</span>
        </button>

        <button
          type="button"
          onClick={handleCopyLink}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-semibold py-2.5 px-3 transition-colors cursor-pointer whitespace-nowrap"
        >
          {feedback === 'link' ? (
            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          ) : (
            <Link2 className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{feedback === 'link' ? 'Link Copied!' : 'Copy Link'}</span>
        </button>

        <a
          href={twitterUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-semibold py-2.5 px-3 transition-colors whitespace-nowrap"
        >
          <span>Share on X</span>
        </a>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-semibold py-2.5 px-3 transition-colors whitespace-nowrap"
        >
          <span>WhatsApp</span>
        </a>
      </div>
    </div>
  );
}
