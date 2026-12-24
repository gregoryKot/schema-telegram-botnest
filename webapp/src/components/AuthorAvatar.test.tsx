// @vitest-environment jsdom
// AuthorPhoto — фотокарточка с наклейкой Talk: одна на «Кто это делает» лендинга и листы
// «Поговорить» без терапевта (перенос из pages/landing, редизайн 2026-11).
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { AuthorPhoto } from './AuthorAvatar';

afterEach(() => cleanup());

describe('AuthorPhoto', () => {
  it('фото в рамке и наклейка Talk-декором; класс места доезжает до рамки', () => {
    const { container } = render(<AuthorPhoto className="pl2-author-frame" />);
    const frame = container.firstElementChild as HTMLElement;
    expect(frame.className).toBe('author-photo pl2-author-frame');
    const img = screen.getByAltText('Григорий Котляревский') as HTMLImageElement;
    expect(img.getAttribute('src')).toBe('/gregory.jpg');
    expect(img.getAttribute('loading')).toBe('lazy');
    const sticker = frame.querySelector('.author-photo-sticker .scn-sign');
    expect(sticker?.getAttribute('aria-hidden')).toBe('true');
    expect(sticker?.querySelectorAll('svg.pp-art').length).toBe(2);
  });

  it('свой адрес фото; сломанное фото прячет карточку целиком, а не оставляет пустую рамку', () => {
    const { container } = render(<AuthorPhoto photo="/uploads/me.jpg" />);
    const frame = container.firstElementChild as HTMLElement;
    expect(frame.className).toBe('author-photo');
    const img = screen.getByAltText('Григорий Котляревский');
    expect(img.getAttribute('src')).toBe('/uploads/me.jpg');
    fireEvent.error(img);
    expect(frame.style.display).toBe('none');
  });
});
