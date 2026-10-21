import 'package:flutter_test/flutter_test.dart';
import 'package:imokay/main.dart';
import 'package:imokay/presentation/pages/home_page.dart';
import 'package:flutter/material.dart';

void main() {
  testWidgets('shows check-in home', (tester) async {
    await tester.pumpWidget(const ImOkayApp());

    expect(find.text("I'm Okay"), findsOneWidget);
    expect(find.text("I'm okay"), findsOneWidget);
    expect(find.text('Sara'), findsOneWidget);
  });

  testWidgets('records a daily check-in', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: HomePage(now: DateTime(2026, 10, 13, 9, 15)),
      ),
    );

    await tester.tap(find.text("I'm okay"));
    await tester.pump();

    expect(find.text('You are checked in'), findsOneWidget);
    expect(find.textContaining('Checked in at 09:15'), findsOneWidget);
    expect(find.text('No alert needed today'), findsOneWidget);
  });
}
