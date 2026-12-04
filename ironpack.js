// محمل ومحرّك مجسمات المدينة الحديدية والحيوانات الجديدة وطور الزومبي
const IronPack = {
  images: new Map(),
  records: new Map(),
  loaded: false,
  init() {
    if (typeof window.IRON_PACK_MANIFEST === 'undefined') return;
    const list = window.IRON_PACK_MANIFEST.assets || window.IRON_PACK_MANIFEST.items || [];
    for (const a of list) {
      this.records.set(a.id, a);
      const img = new Image();
      img.decoding = 'async';
      const embedded = typeof IRON_IMAGES_DATA !== 'undefined' && IRON_IMAGES_DATA[a.id];
      img.src = embedded ? embedded : ('iron_age_city_zombie_pack/' + (a.pngFile || a.file));
      this.images.set(a.id, img);
    }
    this.loaded = true;
  },
  get(id) {
    const img = this.images.get(id);
    return img && img.complete && img.naturalWidth > 0 ? img : null;
  },
  draw(ctx, id, x, y, opts) {
    const img = this.get(id);
    const asset = this.records.get(id);
    if (!img || !asset) return false;
    const o = opts || {};
    const frames = asset.frames || 1;
    const fw = asset.frameWidth || (frames > 1 ? Math.floor(img.naturalWidth / frames) : (asset.width || img.naturalWidth));
    const fh = asset.frameHeight || asset.height || img.naturalHeight;
    const frame = ((Math.floor(o.frame || 0) % frames) + frames) % frames;
    const sc = o.scale !== undefined ? o.scale : 1;
    const tw = o.width || fw * sc;
    const th = o.height || fh * sc;
    ctx.save();
    if (o.opacity !== undefined) ctx.globalAlpha *= o.opacity;
    ctx.translate(x, y);
    if (o.rotation) ctx.rotate(o.rotation);
    ctx.drawImage(img, frame * fw, 0, fw, fh, -tw / 2, -th / 2, tw, th);
    ctx.restore();
    return true;
  }
};
IronPack.init();
