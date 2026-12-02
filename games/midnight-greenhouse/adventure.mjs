import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { URL } from 'node:url';

export async function buildAdventure(campaign, tuning, sprites) {
  const pack = JSON.parse(await readFile(new URL('./design/greenhouse-expedition/CONTENT.json', import.meta.url), 'utf8'));
  assert.equal(pack.schemaVersion, 1);
  const rooms = pack.rooms.slice(0, 2);
  assert.deepEqual(rooms.map(({ id }) => id), ['exp-courtyard', 'exp-burrow']);
  const find = (id) => tuning.enemies.find((enemy) => enemy.id === id);
  const { speedTilesPerSecond, biteDamage, biteSeconds, coreDamage } = find('digger');
  const hostiles = {
    walker: find('walker'),
    ceramic: { ...find('porter'), id: 'ceramic', label: 'Kén Sành', hp: 200, armor: 70, biteDamage: 26, speedTilesPerSecond: .22 },
    borer: { id: 'borer', label: 'Bọ Mũi Khoan', hp: 116, speedTilesPerSecond, biteDamage, biteSeconds, coreDamage },
  };
  return Object.fromEntries(rooms.map((room, roomIndex) => {
    const board = campaign[room.board];
    const cards = tuning.plants;
    const columns = room.mechanics.includes('column') ? [{ lane: 1, col: 5, hp: 4 }, { lane: 2, col: 5, hp: 4 }] : [];
    const used = new Set();
    const waves = room.waves.map((roster, waveIndex) => {
      let slot = 0;
      const groups = roster.split(',').flatMap((entry) => {
        const [id, count] = entry.split(':');
        assert.ok(Object.hasOwn(hostiles, id) && /^[1-9][0-9]*$/.test(count));
        used.add(id);
        return Array.from({ length: Number(count) }, () => {
          const index = slot++;
          return {
            enemy: id, lane: (index + waveIndex + roomIndex) % 4 + 1,
            count: 1, gapSeconds: 0, offsetSeconds: index * (waveIndex === 3 ? 3.4 : 1.4),
          };
        });
      });
      return { number: waveIndex + 1, atSeconds: [12, 44, 77, 114][waveIndex], announceLeadSeconds: 6, groups };
    });
    return [room.id, {
      ...board, cards, hostiles: [...used].map((id) => hostiles[id]),
      sprites,
      level: { id: room.id, title: room.titleVi, startingStock: 275, coreHealth: 3, waterEnabled: true,
        suggestedDeck: ['pitcher', 'fern', 'bramble', 'moss', 'orchid', 'pod'],
        cardUnlocks: {}, faults: [], waves },
      drops: { ...board.drops, openingAmbientValue: 62, ambientValue: 24, eliteIds: ['ceramic', 'borer'] },
      preparationSeconds: 10, adventure: { columns, keeper: 'sprout' },
      reward: { shards: room.shards, xp: room.xp, item: room.unlockItems[0] },
    }];
  }));
}

export function adventureGuide(rooms) {
  const enemies = [
    {
      id: 'ceramic', name: 'Kén Sành', role: 'Giáp gốm', firstSeen: 'Sân Gạch Nứt',
      strength: 'Vỏ gốm chịu đòn trước khi cơ thể mất HP.',
      limitation: 'Vỏ vỡ thì không hồi lại. Rêu Thành giữ nó đủ lâu để phá vỏ.',
      howTo: 'Kén thu chân rồi vồ về phía cây. Dồn nhiều Dương Xỉ cùng luống để phá vỏ.',
      tip: 'Dời hàng bắn ra trước Cột Gốm nếu cần bắn Kén sớm.',
      related: ['fern', 'moss', 'ceramic-column'],
    },
    {
      id: 'borer', name: 'Bọ Mũi Khoan', role: 'Đổi vị trí', firstSeen: 'Luống Bị Khoan',
      strength: 'Có thể chui qua cây đứng đầu luống một lần.',
      limitation: 'Giữ chân trong lúc khoan hoặc rọi Đèn Đom Đóm sẽ buộc Bọ trồi tại chỗ.',
      howTo: 'Nhìn hai vòng trên đất. Vòng xanh là ô trồi sau hàng cây đầu.',
      tip: 'Đặt thêm cây sau hàng đầu để chặn điểm trồi.',
      related: ['bramble', 'lamp', 'moss'],
    },
  ].map((entry) => ({ ...entry, stats: Object.values(rooms).flatMap((room) => room.hostiles).find(({ id }) => id === entry.id) }));
  return { enemies, skills: [
    {
      id: 'sprout-rhythm', name: 'Nhịp Ươm', role: 'Gác Mầm', firstSeen: 'Sân Gạch Nứt',
      strength: 'Rút ngắn cùng lúc mọi thẻ đang hồi.',
      limitation: 'Hồi kỹ năng 42 giây. Chỉ kích hoạt khi có ít nhất một thẻ đang hồi.',
      howTo: 'Nhấn K hoặc chạm Nhịp Ươm trong trận để giảm 3 giây hồi thẻ.',
      tip: 'Dùng ngay sau khi trồng nhiều loại cây để lấy lượt trồng mới sớm hơn.',
      related: ['fern', 'moss'],
    },
    {
      id: 'ceramic-column', name: 'Cột Gốm', role: 'Vật cản', firstSeen: 'Sân Gạch Nứt',
      strength: 'Chặn bốn viên đạn Dương Xỉ. Không trồng được trên ô có cột.',
      limitation: 'Tia Lan Sét và vụ nổ đánh qua cột.',
      howTo: 'Đặt Dương Xỉ ở phía ngoài cột hoặc bắn cho đến khi cột vỡ.',
      tip: 'Đếm vạch sáng ở chân cột để biết số viên còn chắn được.',
      related: ['fern', 'orchid', 'ceramic'],
    },
  ] };
}
