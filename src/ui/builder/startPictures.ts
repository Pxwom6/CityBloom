import { STARTS } from '../../builder/starts';
import type { Recipe } from '../../models/kit/recipe';
import { BuilderView } from '../../render/builderView';

/** Buildings' pictures, one after another, by a view of their own that is gone when they are done. */
export async function picturesOf(
  list: readonly Recipe[],
  width: number,
  height: number,
  got: (i: number, picture: string) => void,
): Promise<void> {
  const canvas = document.createElement('canvas');
  let view: BuilderView | null = null;
  try {
    view = new BuilderView(canvas, { pixelRatio: 1, shadows: true });
    view.resize(width, height, { x: 0, y: 0, w: width, h: height });
    for (const [i, r] of list.entries()) {
      view.show(r);
      const picture = view.picture(r, width, height);
      if (!picture) break;
      got(i, picture);
      // (A finger that comes now is answered between two of them.)
      await new Promise((done) => setTimeout(done, 0));
    }
  } catch (e) {
    console.warn('No pictures of the buildings', e);
  } finally {
    view?.dispose();
  }
}

/** The starts' pictures, made once (nothing to download). */
class StartPictures {
  readonly here = new Map<string, string>();
  private coming: Promise<ReadonlyMap<string, string>> | null = null;

  make(): Promise<ReadonlyMap<string, string>> {
    return (this.coming ??= this.all().finally(() => {
      if (this.here.size < STARTS.length) this.coming = null;
    }));
  }

  private async all(): Promise<ReadonlyMap<string, string>> {
    const left = STARTS.filter((s) => !this.here.has(s.id));
    if (left.length)
      await picturesOf(
        left.map((s) => s.recipe),
        320,
        240,
        (i, p) => this.here.set(left[i]!.id, p),
      );
    return new Map(this.here);
  }
}
export const startPictures = new StartPictures();
