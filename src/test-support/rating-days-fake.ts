// Фейк `rating.groupBy({by:['date']})` поверх `rating.findMany` теста: дни
// серии читает groupBy, а фикстуры аналитики задают строки через findMany.
export function withRatingDays<T>(prisma: T): T {
  const { rating } = prisma as {
    rating: {
      findMany: (args: unknown) => Promise<{ date: string }[]>;
      groupBy?: unknown;
    };
  };
  rating.groupBy = jest.fn(async (args: { where: unknown }) => {
    const rows = await rating.findMany({ where: args.where });
    return [...new Set(rows.map((r) => r.date))].map((date) => ({ date }));
  });
  return prisma;
}
