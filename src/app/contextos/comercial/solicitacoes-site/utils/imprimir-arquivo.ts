export function imprimirArquivo(arquivo: Blob, aoFalhar: () => void): void {
  const url = URL.createObjectURL(arquivo);
  const quadro = document.createElement('iframe');
  quadro.style.position = 'fixed';
  quadro.style.right = '0';
  quadro.style.bottom = '0';
  quadro.style.width = '0';
  quadro.style.height = '0';
  quadro.style.border = '0';
  quadro.setAttribute('aria-hidden', 'true');

  const limpar = () => {
    quadro.remove();
    URL.revokeObjectURL(url);
  };

  quadro.onload = () => {
    try {
      const janela = quadro.contentWindow;
      if (!janela) throw new Error('sem janela');
      janela.addEventListener('afterprint', limpar, { once: true });
      janela.focus();
      janela.print();
      setTimeout(limpar, 60000);
    } catch {
      limpar();
      aoFalhar();
    }
  };

  quadro.src = url;
  document.body.appendChild(quadro);
}
